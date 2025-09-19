// Webhook handler for recording status callbacks from Twilio
// This function receives status updates when recordings start, complete, or fail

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
  console.log('📡 Recording status callback received:', event);

  const {
    RecordingSid,
    RecordingStatus,
    RecordingDuration,
    RecordingChannels,
    ConferenceSid,
    RecordingUrl,
    ErrorCode,
    ErrorMessage
  } = event;

  console.log(`📊 Recording Status Update:`);
  console.log(`   Recording SID: ${RecordingSid}`);
  console.log(`   Conference SID: ${ConferenceSid}`);
  console.log(`   Status: ${RecordingStatus}`);
  console.log(`   Duration: ${RecordingDuration} seconds`);
  console.log(`   Channels: ${RecordingChannels}`);

  if (RecordingUrl) {
    console.log(`   Recording URL: ${RecordingUrl}`);
  }

  if (ErrorCode) {
    console.error(`❌ Recording Error: ${ErrorCode} - ${ErrorMessage}`);
  }

  // Here you could:
  // 1. Update a database with recording status
  // 2. Send notifications to external systems
  // 3. Trigger post-processing workflows
  // 4. Update Flex task attributes with recording information

  // Example: Update task attributes (you'd need to implement task lookup)
  if (RecordingStatus === 'completed' && RecordingUrl) {
    console.log('✅ Recording completed successfully, could update task attributes');

    // Example implementation:
    // updateTaskAttributes(ConferenceSid, {
    //   consentRecording: {
    //     recordingSid: RecordingSid,
    //     recordingUrl: RecordingUrl,
    //     duration: RecordingDuration,
    //     completedAt: new Date().toISOString()
    //   }
    // });
  }

  // Always respond with 200 to acknowledge receipt
  const response = new Twilio.Response();
  setCorsHeaders(response);
  response.setStatusCode(200);
  response.appendHeader('Content-Type', 'application/json');
  response.setBody(JSON.stringify({
    message: 'Recording status received',
    recordingSid: RecordingSid,
    status: RecordingStatus
  }));
  callback(null, response);

  // Helper function example (you'd implement this based on your needs)
  function updateTaskAttributes(conferenceSid, attributes) {
    // This would require:
    // 1. Finding the task associated with the conference
    // 2. Updating the task attributes
    // 3. Handling any errors

    console.log('📝 Would update task attributes for conference:', conferenceSid, attributes);
  }
};