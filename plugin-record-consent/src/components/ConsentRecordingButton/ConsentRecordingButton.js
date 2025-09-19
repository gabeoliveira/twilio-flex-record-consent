import React, { useState, useEffect } from 'react';
import { useFlexSelector, IconButton } from '@twilio/flex-ui';

import { ConsentRecordingService } from '../../services/ConsentRecordingService';

const ConsentRecordingButton = ({ manager }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingData, setRecordingData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Get current task from Flex state
  const task = useFlexSelector((state) => state.flex.view.selectedTaskSid
    ? state.flex.worker.tasks.get(state.flex.view.selectedTaskSid)
    : null
  );

  const conferenceSid = task?.conference?.conferenceSid;

  // For debugging - let's see what's available in the task
  useEffect(() => {
    if (task) {
      console.log('🔍 Debugging task object:', {
        taskSid: task.sid,
        attributes: task.attributes,
        conference: task.conference,
        callSid: task.attributes?.call_sid,
        customerCallSid: task.attributes?.customer_call_sid,
        taskType: task.taskType,
        channelType: task.channelType
      });
    }
  }, [task]);

  useEffect(() => {
    // Check if there's already an active consent recording for this task
    if (task) {
      const existingRecording = ConsentRecordingService.getActiveRecording(task.sid);
      if (existingRecording) {
        setIsRecording(true);
        setRecordingData(existingRecording);
      }
    }
  }, [task]);

  const handleStartRecording = async () => {
    if (!task || !conferenceSid) {
      console.error('No task or conference SID available');
      return;
    }

    // Try to find customer call SID from task attributes
    const customerCallSid = task.attributes?.conference?.participants?.customer ||
                           task.attributes?.call_sid ||
                           task.attributes?.customer_call_sid ||
                           task.attributes?.callSid;

    if (!customerCallSid) {
      console.error('❌ Could not find customer call SID in task attributes');
      alert('Customer call SID not found'); // Temporary simple notification
      return;
    }

    setLoading(true);
    try {
      console.log('🎙️ Starting consent recording for customer call:', customerCallSid);

      const result = await ConsentRecordingService.startConsentRecording({
        customerCallSid,
        taskSid: task.sid,
        agentSid: manager.workerClient.sid,
        manager
      });

      if (result.success) {
        setIsRecording(true);
        setRecordingData(result);
        console.log('✅ Consent recording started:', result.recordingSid);
      } else {
        console.error('❌ Failed to start consent recording:', result.error);
        alert(`Failed to start consent recording: ${result.error}`); // Temporary simple notification
      }
    } catch (error) {
      console.error('❌ Error starting consent recording:', error);
      alert('Failed to start consent recording'); // Temporary simple notification
    } finally {
      setLoading(false);
    }
  };

  const handleStopRecording = async () => {
    if (!recordingData?.recordingSid) {
      console.error('No recording SID available');
      return;
    }

    // Get customer call SID the same way as start function
    const customerCallSid = task.attributes?.conference?.participants?.customer ||
                           task.attributes?.call_sid ||
                           task.attributes?.customer_call_sid ||
                           task.attributes?.callSid;

    if (!customerCallSid) {
      console.error('❌ Could not find customer call SID for stopping recording');
      alert('Customer call SID not found for stopping'); // Temporary simple notification
      return;
    }

    setLoading(true);
    try {
      console.log('⏹️ Stopping consent recording:', recordingData.recordingSid);

      const result = await ConsentRecordingService.stopConsentRecording({
        recordingSid: recordingData.recordingSid,
        taskSid: task.sid,
        customerCallSid,
        manager
      });

      if (result.success) {
        setIsRecording(false);
        setRecordingData(null);
        console.log('✅ Consent recording stopped');
      } else {
        console.error('❌ Failed to stop consent recording:', result.error);
      }
    } catch (error) {
      console.error('❌ Error stopping consent recording:', error);
    } finally {
      setLoading(false);
    }
  };

  // Don't render if no task or not a voice task
  if (!task || task.channelType !== 'voice' || !conferenceSid) {
    return null;
  }

  return (
    <IconButton
      icon={isRecording ? "HoldBoldSmall" : "Volume"}
      disabled={loading}
      onClick={isRecording ? handleStopRecording : handleStartRecording}
      title={isRecording ? "Stop consent recording" : "Start consent recording"}
      variant={isRecording ? "destructive" : "primary"}
    />
  );
};

export default ConsentRecordingButton;