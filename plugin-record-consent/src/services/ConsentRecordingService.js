/**
 * Service for managing consent recordings via Conference Recording API
 */

// In-memory storage for active recordings (in production, use Redux or similar)
const activeRecordings = new Map(); // taskSid -> recordingData

export class ConsentRecordingService {
  static baseUrl = process.env.REACT_APP_SERVERLESS_BASE_URL || 'https://your-account-sid-dev.twil.io';

  /**
   * Start a consent recording on the customer's call leg
   */
  static async startConsentRecording({ customerCallSid, taskSid, agentSid, manager }) {
    try {
      console.log('📡 Starting consent recording via API:', {
        customerCallSid,
        taskSid,
        agentSid
      });

      const token = manager.user.token;

      const response = await fetch(`${this.baseUrl}/start-consent-recording`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          Token: token,
          customerCallSid,
          taskSid,
          agentSid,
          recordingChannels: 'mono', // Record only customer for consent
          recordingStatusCallback: `${this.baseUrl}/recording-status`
        })
      });

      const result = await response.json();

      if (result.success) {
        console.log('✅ Backend returned success, creating recording data...');

        // Store recording data for later reference
        const recordingData = {
          recordingSid: result.recordingSid,
          customerCallSid,
          callSid: result.callSid,
          taskSid,
          agentSid,
          startTime: new Date().toISOString(),
          status: 'recording'
        };

        console.log('✅ Recording data created:', recordingData);

        activeRecordings.set(taskSid, recordingData);
        console.log('✅ About to return success from service');
        return { success: true, ...recordingData };
      } else {
        console.log('❌ Backend returned failure:', result);
        throw new Error(result.error || 'Failed to start recording');
      }

    } catch (error) {
      console.error('❌ ConsentRecordingService.startConsentRecording error:', error);
      return {
        success: false,
        error: error.message || 'Failed to start consent recording'
      };
    }
  }

  /**
   * Stop a consent recording
   */
  static async stopConsentRecording({ recordingSid, taskSid, customerCallSid, manager }) {
    try {
      console.log('📡 Stopping consent recording via API:', {
        recordingSid,
        taskSid,
        customerCallSid
      });

      const token = manager.user.token;

      const response = await fetch(`${this.baseUrl}/stop-consent-recording`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          Token: token,
          recordingSid,
          taskSid,
          customerCallSid
        })
      });

      const result = await response.json();

      if (result.success) {
        // Update recording data
        const recordingData = activeRecordings.get(taskSid);
        if (recordingData) {
          recordingData.status = 'stopped';
          recordingData.endTime = new Date().toISOString();
          recordingData.duration = result.duration;
        }

        return { success: true, ...result };
      } else {
        throw new Error(result.error || 'Failed to stop recording');
      }

    } catch (error) {
      console.error('❌ ConsentRecordingService.stopConsentRecording error:', error);
      return {
        success: false,
        error: error.message || 'Failed to stop consent recording'
      };
    }
  }

  /**
   * Get status of a consent recording
   */
  static async getRecordingStatus({ recordingSid, manager }) {
    try {
      const token = manager.user.token;

      const response = await fetch(`${this.baseUrl}/recording-status`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          Token: token,
          recordingSid
        })
      });

      return await response.json();

    } catch (error) {
      console.error('❌ ConsentRecordingService.getRecordingStatus error:', error);
      return {
        success: false,
        error: error.message || 'Failed to get recording status'
      };
    }
  }

  /**
   * Get active recording for a task
   */
  static getActiveRecording(taskSid) {
    return activeRecordings.get(taskSid);
  }

  /**
   * Get all active recordings
   */
  static getAllActiveRecordings() {
    return Array.from(activeRecordings.values());
  }

  /**
   * Clean up recordings when task is completed
   */
  static async cleanupRecordings(task) {
    const recordingData = activeRecordings.get(task.sid);

    if (recordingData && recordingData.status === 'recording') {
      console.log('🧹 Cleaning up active consent recording for completed task:', task.sid);

      try {
        // Stop any active recordings
        await this.stopConsentRecording({
          recordingSid: recordingData.recordingSid,
          taskSid: task.sid,
          manager: window.Twilio?.Flex?.Manager?.getInstance()
        });
      } catch (error) {
        console.error('❌ Error during cleanup:', error);
      }
    }

    // Remove from memory
    activeRecordings.delete(task.sid);
  }

  /**
   * Clear all recordings (for testing)
   */
  static clearAllRecordings() {
    activeRecordings.clear();
  }
}