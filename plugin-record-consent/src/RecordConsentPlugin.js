import React from 'react';
import { FlexPlugin } from '@twilio/flex-plugin';

import ConsentRecordingButton from './components/ConsentRecordingButton/ConsentRecordingButton';
import { ConsentRecordingService } from './services/ConsentRecordingService';

const PLUGIN_NAME = 'RecordConsentPlugin';

export default class RecordConsentPlugin extends FlexPlugin {
  constructor() {
    super(PLUGIN_NAME);
  }

  /**
   * This code is run when your plugin is being started
   * Use this to modify any UI components or attach to the actions framework
   *
   * @param flex { typeof import('@twilio/flex-ui') }
   */
  async init(flex, manager) {
    this.addConsentRecordingButton(flex, manager);
    this.setupConferenceRecording(flex, manager);
  }

  /**
   * Add consent recording button to voice tasks
   */
  addConsentRecordingButton(flex, manager) {
    // Add button to CallCanvasActions for voice tasks only
    flex.CallCanvasActions.Content.add(
      <ConsentRecordingButton key="consent-recording-button" manager={manager} />,
      {
        sortOrder: 1,
        if: (props) => props.task?.channelType === 'voice'
      }
    );
  }

  /**
   * Setup conference recording control on task acceptance
   */
  setupConferenceRecording(flex, manager) {
    // Enable recording when voice task is accepted
    flex.Actions.addListener('afterAcceptTask', (payload) => {
      const { task } = payload;

      if (task.channelType === 'voice') {
        console.log('🎙️ Voice task accepted, enabling conference recording', task.sid);

        // Set conference options to enable recording
        flex.Actions.invokeAction('SetConferenceOptions', {
          task,
          conferenceOptions: {
            record: true, // Enable master recording
            recordingChannels: 'dual', // Record both channels
            recordingStatusCallback: `${process.env.REACT_APP_SERVERLESS_BASE_URL}/recording-status`,
            statusCallback: `${process.env.REACT_APP_SERVERLESS_BASE_URL}/conference-status`
          }
        });
      }
    });

    // Clean up when task is completed
    flex.Actions.addListener('afterCompleteTask', (payload) => {
      const { task } = payload;

      if (task.channelType === 'voice') {
        console.log('📞 Voice task completed, cleaning up recordings', task.sid);
        // Clean up any active consent recordings
        ConsentRecordingService.cleanupRecordings(task);
      }
    });
  }
}
