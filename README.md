# Twilio Flex Consent Recording Plugin

A Flex plugin that enables **unilateral consent recording** by recording the customer's call leg specifically for consent-based recording scenarios.

## 🎯 **How It Works**

1. **Call Leg Identification**: The plugin identifies the customer's specific call leg within the conference
2. **Unilateral Recording**: Records only the customer's audio using Twilio's Call Recording API
3. **Independent Control**: Start/stop consent recordings without affecting the main call recording
4. **API Integration**: Uses Twilio's Call Recording API via serverless functions

## 🏗️ **Architecture**

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────────┐
│  Flex Plugin    │───▶│ Serverless Funcs │───▶│  Call Recording API │
│                 │    │                  │    │                     │
│ • Record Button │    │ • start-consent  │    │ • Customer Call Leg │
│ • State Mgmt    │    │ • stop-consent   │    │ • Mono Channel      │
│ • Call SID      │    │ • status-webhook │    │ • Independent       │
│   Detection     │    │                  │    │   Control           │
└─────────────────┘    └──────────────────┘    └─────────────────────┘
```

## 🚀 **Quick Start**

### 1. Plugin Setup

```bash
cd plugin-record-consent
npm install
cp .env.example .env
# Edit .env file with your serverless URL
```

### 2. Serverless Functions Setup

```bash
cd serverless-record-consent
npm install
twilio-run deploy
```

### 3. Configuration

#### Plugin Environment Variables

**Edit your plugin `.env` file:**
```env
REACT_APP_SERVERLESS_BASE_URL=https://your-domain.twil.io
REACT_APP_RECORDING_CHANNELS=mono
REACT_APP_AUTO_RECORD_CONFERENCES=true
```

| Variable | Description | Required | Default | Example |
|----------|-------------|----------|---------|---------|
| `REACT_APP_SERVERLESS_BASE_URL` | Base URL of your deployed serverless functions | ✅ Yes | - | `https://my-functions-1234.twil.io` |
| `REACT_APP_RECORDING_CHANNELS` | Recording channel configuration | ❌ No | `mono` | `mono` or `dual` |
| `REACT_APP_AUTO_RECORD_CONFERENCES` | Whether conferences auto-record | ❌ No | `true` | `true` or `false` |

#### Serverless Environment Variables

**Edit your serverless `.env` file (for local development only):**
```env
ACCOUNT_SID=your_account_sid
AUTH_TOKEN=your_auth_token
```

| Variable | Description | Required | Default | Example |
|----------|-------------|----------|---------|---------|
| `ACCOUNT_SID` | Your Twilio Account SID | 🧪 Local only | Auto-populated in cloud | `ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` |
| `AUTH_TOKEN` | Your Twilio Auth Token | 🧪 Local only | Auto-populated in cloud | `your_auth_token_here` |

> **Note**: When deployed to Twilio, these credentials are automatically provided by the platform. They're only needed for local testing with `twilio-run`.

### 4. Deploy Plugin

```bash
twilio flex:plugins:build
twilio flex:plugins:deploy --changelog "Customer consent recording"
twilio flex:plugins:release --plugin plugin-record-consent@0.0.1
```

## 📋 **Features**

### ✅ **What Works**
- **Customer-only recording** for consent scenarios
- **Independent start/stop** control for consent recordings
- **Unilateral recording** (only customer audio)
- **Real-time status updates** via webhooks
- **Mono-channel recording** (customer voice only)
- **Automatic cleanup** when tasks complete

### ⚠️ **Key Implementation Details**

**Call Leg Recording Approach:**
- ✅ **Customer call leg**: Records only the customer's audio for consent
- ✅ **Works with existing call recordings**: Independent of conference/call recording settings
- ✅ **Unilateral consent**: Perfect for consent-only scenarios

**Customer Call SID Detection:**
- Plugin automatically detects customer call SID from task attributes
- Path: `task.attributes.conference.participants.customer`
- Fallback paths: `task.attributes.call_sid`, `task.attributes.customer_call_sid`

## 🔧 **API Endpoints**

### Start Consent Recording
```bash
POST /start-consent-recording
{
  "Token": "flex_jwt_token",
  "customerCallSid": "CA...",
  "taskSid": "WT...",
  "agentSid": "WK...",
  "recordingChannels": "mono"
}
```

### Stop Consent Recording
```bash
POST /stop-consent-recording
{
  "Token": "flex_jwt_token",
  "recordingSid": "RE...",
  "customerCallSid": "CA...",
  "taskSid": "WT..."
}
```

## 🎮 **Usage**

1. **Agent accepts call**: Normal call flow starts
2. **Agent needs consent**: Click "Start Consent Recording" button
3. **Consent recording**: Customer's audio is recorded separately
4. **End consent**: Click "Stop Consent Recording" button
5. **Call ends**: Consent recording is automatically cleaned up

## 🔍 **Debugging**

### Plugin Logs
```javascript
// Check browser console for:
console.log('🔍 Debugging task object:', { customerCallSid: 'CA...' });
console.log('✅ Consent recording started:', result.recordingSid);
```

### Serverless Logs
```bash
twilio-run logs
# Look for:
# ✅ Customer call recording started successfully
# 📊 Recording metadata: {...}
```

### Recording Status
```javascript
// Check active recordings
ConsentRecordingService.getAllActiveRecordings();
```

## 🛠️ **Customization**

### Recording Options
```javascript
// In serverless function
const recordingParams = {
  recordingChannels: 'mono', // Customer audio only
  recordingStatusCallback: 'webhook_url'
};
```

### Button Styling
```javascript
// In ConsentRecordingButton.js
<IconButton
  icon={isRecording ? "HoldBoldSmall" : "Volume"}
  variant={isRecording ? "destructive" : "primary"}
  title={isRecording ? "Stop consent recording" : "Start consent recording"}
/>
```

## 🔒 **Security**

- Uses `twilio-flex-token-validator` for authentication
- Tokens passed in request body (not headers)
- CORS enabled for Flex domain access
- Customer call SID validation
- Proper error handling and validation

## 📊 **Monitoring**

- Recording status webhooks for real-time updates
- Automatic cleanup on task completion
- Error handling and logging
- Duration and cost tracking
- Customer call leg specific monitoring

## 🎯 **Why This Works**

1. **Unilateral consent recording** - captures only customer audio as needed
2. **Independent control** - doesn't interfere with existing call recording settings
3. **Simple and reliable** - leverages Twilio's proven Call Recording API
4. **Production-ready** - comprehensive error handling and monitoring

This solution provides a clean, focused approach to consent recording by targeting the specific call leg that needs to be recorded.