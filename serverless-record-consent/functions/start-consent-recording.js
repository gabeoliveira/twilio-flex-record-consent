const TokenValidator = require('twilio-flex-token-validator').functionValidator;
const Twilio = require('twilio');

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
    console.log('🎙️ start-consent-recording called with event:', event);

    const { conferenceSid, taskSid, agentSid, customerCallSid, recordingChannels = 'mono', recordingStatusCallback } = event;

    // Validate required parameters
    if (!taskSid || !agentSid || !customerCallSid) {
      console.error('❌ Missing required parameters:', {
        taskSid: !!taskSid,
        agentSid: !!agentSid,
        customerCallSid: !!customerCallSid
      });

      const response = new Twilio.Response();
      setCorsHeaders(response);
      response.setStatusCode(400);
      response.appendHeader('Content-Type', 'application/json');
      response.setBody({
        success: false,
        error: 'Missing required parameters: taskSid, agentSid, and customerCallSid'
      });
      return callback(null, response);
    }

    console.log(`📞 Starting consent recording for customer call: ${customerCallSid}`);
    console.log(`🏷️ Task: ${taskSid}, Agent: ${agentSid}`);

    const client = context.getTwilioClient();

    // Record the customer's call leg using the working SDK method
    // This records only the customer audio (unilateral consent recording)
    const recordingParams = {
      recordingChannels: recordingChannels
    };

    if (recordingStatusCallback) {
      recordingParams.recordingStatusCallback = recordingStatusCallback;
    }

    client.calls(customerCallSid)
      .recordings
      .create(recordingParams)
      .then(recording => {
        console.log(`✅ Customer call recording started successfully:`);
        console.log(`   Recording SID: ${recording.sid}`);
        console.log(`   Call SID: ${recording.callSid}`);
        console.log(`   Status: ${recording.status}`);
        console.log(`   Channels: ${recording.channels}`);

        const recordingMetadata = {
          recordingSid: recording.sid,
          callSid: recording.callSid,
          customerCallSid: customerCallSid,
          taskSid: taskSid,
          agentSid: agentSid,
          recordingType: 'consent',
          startTime: new Date().toISOString(),
          status: recording.status,
          channels: recording.channels
        };

        console.log(`📊 Recording metadata:`, recordingMetadata);

        const response = new Twilio.Response();
        setCorsHeaders(response);
        response.setStatusCode(200);
        response.appendHeader('Content-Type', 'application/json');
        response.setBody({
          success: true,
          recordingSid: recording.sid,
          callSid: recording.callSid,
          customerCallSid: customerCallSid,
          status: recording.status,
          channels: recording.channels,
          metadata: recordingMetadata,
          message: 'Customer consent recording started successfully'
        });
        callback(null, response);
      })
      .catch(error => {
        console.error('❌ Error starting customer call recording:', error);

        let errorMessage = 'Failed to start customer consent recording';
        let statusCode = 500;

        if (error.code === 20404) {
          errorMessage = `Call ${customerCallSid} not found or not active`;
          statusCode = 404;
        } else if (error.code === 20429) {
          errorMessage = 'Rate limit exceeded. Please try again later';
          statusCode = 429;
        } else if (error.code === 21218) {
          errorMessage = 'Call is not in a recordable state';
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