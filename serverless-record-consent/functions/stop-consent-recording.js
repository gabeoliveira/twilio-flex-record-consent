const TokenValidator = require('twilio-flex-token-validator').functionValidator;

// Add CORS headers to all responses
const setCorsHeaders = (response) => {
  response.appendHeader('Access-Control-Allow-Origin', '*');
  response.appendHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.appendHeader('Access-Control-Allow-Headers', 'Content-Type, Token, Authorization');
  response.appendHeader('Access-Control-Max-Age', '86400');
  return response;
};

exports.handler = function(context, event, callback) {
  // Handle preflight OPTIONS request
  if (event.httpMethod === 'OPTIONS') {
    const response = new Twilio.Response();
    setCorsHeaders(response);
    response.setStatusCode(200);
    return callback(null, response);
  }

  // Use TokenValidator for actual requests
  return TokenValidator(function(context, event, callback) {
  console.log('⏹️ stop-consent-recording called with event:', event);

  const { recordingSid, taskSid, customerCallSid } = event;

  // Validate required parameters
  if (!recordingSid || !taskSid || !customerCallSid) {
    console.error('❌ Missing required parameters:', {
      recordingSid: !!recordingSid,
      taskSid: !!taskSid,
      customerCallSid: !!customerCallSid
    });

    const response = new Twilio.Response();
    setCorsHeaders(response);
    response.setStatusCode(400);
    response.appendHeader('Content-Type', 'application/json');
    response.setBody({
      success: false,
      error: 'Missing required parameters: recordingSid, taskSid, and customerCallSid'
    });
    return callback(null, response);
  }

  console.log(`🛑 Stopping consent recording: ${recordingSid} for task: ${taskSid}`);

  const client = context.getTwilioClient();

  // Stop the recording by updating its status to 'stopped'
  // Use the call-specific recording API path
  client.calls(customerCallSid)
    .recordings(recordingSid)
    .update({ status: 'stopped' })
    .then(recording => {
      console.log(`✅ Consent recording stopped successfully:`);
      console.log(`   Recording SID: ${recording.sid}`);
      console.log(`   Status: ${recording.status}`);
      console.log(`   Duration: ${recording.duration} seconds`);
      console.log(`   Price: ${recording.price} ${recording.priceUnit}`);

      // Calculate recording metadata
      const endTime = new Date().toISOString();
      const recordingMetadata = {
        recordingSid: recording.sid,
        taskSid: taskSid,
        recordingType: 'consent',
        endTime: endTime,
        status: recording.status,
        duration: recording.duration,
        price: recording.price,
        priceUnit: recording.priceUnit,
        uri: recording.uri
      };

      console.log(`📊 Final recording metadata:`, recordingMetadata);

      const response = new Twilio.Response();
      setCorsHeaders(response);
      response.setStatusCode(200);
      response.appendHeader('Content-Type', 'application/json');
      response.setBody({
        success: true,
        recordingSid: recording.sid,
        status: recording.status,
        duration: recording.duration,
        price: recording.price,
        priceUnit: recording.priceUnit,
        uri: recording.uri,
        metadata: recordingMetadata,
        message: 'Consent recording stopped successfully'
      });
      callback(null, response);
    })
    .catch(error => {
      console.error('❌ Error stopping consent recording:', error);
      console.error('Full error details:', {
        message: error.message,
        code: error.code,
        moreInfo: error.moreInfo,
        status: error.status,
        details: error.details
      });

      // Provide specific error messages for common issues
      let errorMessage = 'Failed to stop consent recording';
      let statusCode = 500;

      if (error.code === 20404) {
        errorMessage = `Recording ${recordingSid} not found`;
        statusCode = 404;
      } else if (error.code === 21220) {
        errorMessage = 'Recording is already stopped or completed';
        statusCode = 400;
      }

      const response = new Twilio.Response();
      setCorsHeaders(response);
      response.setStatusCode(statusCode);
      response.appendHeader('Content-Type', 'application/json');
      response.setBody({
        success: false,
        error: errorMessage,
        code: error.code,
        details: error.message
      });
      callback(null, response);
    });
  })(context, event, callback);
};