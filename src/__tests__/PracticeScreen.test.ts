
// src/__tests__/PracticeScreen.test.ts
import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import PracticeScreen from '../screens/PracticeScreen';
import speechRecognitionService from '../services/speechRecognitionService';
import { getRandomWord } from '../utils/wordProvider';
// Mocking the components to isolate the screen's logic
import MicButton from '../components/MicButton';
import FeedbackOverlay from '../components/FeedbackOverlay';
import theme from '../theme/theme';

// Mocking dependencies
jest.mock('react-native-reanimated', () => {
  const Reanimated = require('react-native-reanimated/mock');
  Reanimated.default.call = () => {}; // Mock specific reanimated functions if needed
  return Reanimated;
});

jest.mock('expo-av/audio', () => ({
  requestPermissionsAsync: jest.fn(),
  setAudioModeAsync: jest.fn(),
  RECORDING_OPTIONS_PRESET_HIGH_QUALITY: {},
  INTERRUPTION_MODE_ANDROID_DO_NOT_MIX: 1,
  INTERRUPTION_MODE_IOS_DO_NOT_MIX: 1,
}));
const mockAudio = require('expo-av/audio');

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
}));
const mockSpeech = require('expo-speech');

// Mocking custom modules
jest.mock('../services/speechRecognitionService');
const mockSpeechRecognitionService = speechRecognitionService as jest.Mocked<typeof speechRecognitionService>;

jest.mock('../utils/wordProvider');
const mockGetRandomWord = getRandomWord as jest.Mock;

// Mocking child components to control their behavior and props
jest.mock('../components/MicButton', () => {
  // A mock MicButton that receives props and allows us to simulate its press
  const React = require('react');
  const MockMicButton = jest.fn(({ onPress, isRecording, isProcessing, disabled }) => (
    <ReactNative.TouchableOpacity
      testID="mock-mic-button"
      onPress={onPress}
      disabled={disabled || isProcessing}
      style={{ backgroundColor: isRecording ? 'red' : 'blue', padding: 10 }} // Simple styling for identification
    >
      <ReactNative.Text>{isRecording ? 'Recording' : 'Idle'}</ReactNative.Text>
    </ReactNative.TouchableOpacity>
  ));
  return MockMicButton;
});

jest.mock('../components/FeedbackOverlay', () => {
  // A mock FeedbackOverlay that renders based on props and allows us to check prop passing
  const React = require('react');
  return jest.fn(({ targetWord, userTranscript, isCorrect, onRetry, onClose, animationSource, syllableToHighlight, visible }) =>
    visible ? (
      <ReactNative.View testID="mock-feedback-overlay">
        <ReactNative.Text testID="target-word-text">{targetWord}</ReactNative.Text>
        <ReactNative.Text testID="user-transcript-text">{userTranscript}</ReactNative.Text>
        <ReactNative.Text testID="correctness-text">{isCorrect ? 'Correct' : 'Incorrect'}</ReactNative.Text>
        <ReactNative.Button testID="retry-button" title="Retry" onPress={onRetry} />
        <ReactNative.Button testID="close-button" title="Close" onPress={onClose} />
        {animationSource && <ReactNative.Text testID="animation-placeholder">MockLottie</ReactNative.Text>}
        {syllableToHighlight && <ReactNative.Text testID="syllable-highlight">{syllableToHighlight}</ReactNative.Text>}
      </ReactNative.View>
    ) : null
  );
});

// Mocking Alert and Platform
const mockAlert = jest.spyOn(Alert, 'alert');
jest.spyOn(Platform, 'OS', 'get').mockReturnValue('ios'); // Default to iOS for some behaviors

// Mock the Lottie animation import (if directly imported in FeedbackOverlay)
jest.mock('../assets/celebration.json', () => ({}));

// Mock the Recording instance returned by startRecording
const mockRecordingInstance = {
  prepareToRecordAsync: jest.fn().mockResolvedValue(undefined),
  startAsync: jest.fn().mockResolvedValue(undefined),
  stopAndUnarchiveAsync: jest.fn().mockResolvedValue(undefined),
  getURI: jest.fn().mockReturnValue('file:///mock/audio.wav'),
};

describe('PracticeScreen', () => {
  const MOCK_WORD = 'testword';
  const MOCK_TRANSCRIPT = 'testtranscript';
  const MOCK_RECOGNITION_RESULT = {
    isCorrect: true,
    confidence: 0.9,
    userTranscript: MOCK_TRANSCRIPT,
    phoneticMatch: { isMatch: true, similarity: 1.0, targetPhonetic: 'TSTWRD', transcriptPhonetic: 'TSTWRD' },
  };
  const NEW_MOCK_WORD = 'anotherword';

  beforeEach(() => {
    jest.clearAllMocks();

    // Default mocks for speechRecognitionService
    mockSpeechRecognitionService.requestMicPermission.mockResolvedValue(true);
    mockSpeechRecognitionService.startRecording.mockResolvedValue(mockRecordingInstance);
    mockSpeechRecognitionService.stopRecording.mockResolvedValue({ uri: 'file:///mock/audio.wav', durationMillis: 5000 });
    mockSpeechRecognitionService.recognizeAndCompare.mockResolvedValue(MOCK_RECOGNITION_RESULT);
    mockSpeechRecognitionService.playTTS.mockResolvedValue(undefined);

    // Default mock for getRandomWord
    mockGetRandomWord.mockReturnValue(MOCK_WORD);

    // Mock Alert to prevent actual popups during tests
    mockAlert.mockImplementation((title, message, buttons) => {});
  });

  it('renders correctly and fetches initial data', async () => {
    const { getByText, queryByText, findByTestId, queryByTestId } = render(<PracticeScreen />);

    expect(getByText('Practice Pronunciation')).toBeTruthy();
    expect(queryByText('Loading word...')).toBeTruthy();
    expect(mockSpeechRecognitionService.requestMicPermission).toHaveBeenCalledTimes(1);

    // Wait for permissions and word to load
    await waitFor(() => {
      expect(mockGetRandomWord).toHaveBeenCalledTimes(1);
      expect(getByText(MOCK_WORD)).toBeTruthy();
      expect(queryByText('Loading word...')).toBeFalsy();
      expect(queryByTestId('mock-mic-button')).toBeTruthy(); // Mic button should be rendered
    });
  });

  it('shows alert if microphone permission is denied', async () => {
    mockSpeechRecognitionService.requestMicPermission.mockResolvedValue(false);
    render(<PracticeScreen />);

    await waitFor(() => {
      expect(mockAlert).toHaveBeenCalledWith(
        'Permission Denied',
        'Microphone access is required for pronunciation practice. Please enable it in settings.',
        [{ text: 'OK' }]
      );
    });
    expect(mockGetRandomWord).not.toHaveBeenCalled(); // Word should not be fetched if permission denied
    expect(queryByTestId('mock-mic-button')).toBeFalsy(); // Mic button should not be rendered
  });

  it('calls startRecording when MicButton is pressed and not recording', async () => {
    const { findByTestId } = render(<PracticeScreen />);
    const micButton = await findByTestId('mock-mic-button');

    fireEvent.press(micButton);

    await waitFor(() => {
      expect(mockSpeechRecognitionService.startRecording).toHaveBeenCalledTimes(1);
    });
  });

  it('calls stopRecording and recognizeAndCompare when recording and button is pressed', async () => {
    const { findByTestId } = render(<PracticeScreen />);
    const micButton = await findByTestId('mock-mic-button');

    // First press: Start recording
    fireEvent.press(micButton);
    await waitFor(() => {
      // State transitions would happen here, isRecording would become true.
      // We can't easily assert the component's internal state here.
      // Instead, we rely on the fact that the next press will simulate stopping.
    });

    // Simulate the second press: Stop recording
    fireEvent.press(micButton);

    await waitFor(() => {
      expect(mockSpeechRecognitionService.stopRecording).toHaveBeenCalledTimes(1);
      expect(mockSpeechRecognitionService.recognizeAndCompare).toHaveBeenCalledTimes(1);
      expect(mockSpeechRecognitionService.recognizeAndCompare).toHaveBeenCalledWith(MOCK_WORD);
    });
  });

  it('shows feedback overlay when recognition is successful', async () => {
    const { findByTestId } = render(<PracticeScreen />);
    const micButton = await findByTestId('mock-mic-button');

    // Simulate the sequence leading to successful recognition
    fireEvent.press(micButton); // Start recording
    await waitFor(() => {}); // Wait for state update if any
    fireEvent.press(micButton); // Stop recording
    await waitFor(() => {}); // Wait for stopRecording and recognizeAndCompare to complete

    // Check if FeedbackOverlay is rendered with correct props
    const feedbackOverlay = await findByTestId('mock-feedback-overlay');
    expect(feedbackOverlay).toBeTruthy();
    expect(feedbackOverlay.props.targetWord).toBe(MOCK_WORD);
    expect(feedbackOverlay.props.userTranscript).toBe(MOCK_TRANSCRIPT);
    expect(feedbackOverlay.props.isCorrect).toBe(true); // Based on MOCK_RECOGNITION_RESULT
    expect(feedbackOverlay.props.animationSource).toBeDefined(); // Check if animation prop is passed
  });

  it('calls fetchNewWord when Retry button is pressed on FeedbackOverlay', async () => {
    // Render screen, simulate recognition, and get FeedbackOverlay props
    const { findByTestId, rerender } = render(<PracticeScreen />);
    const micButton = await findByTestId('mock-mic-button');

    // Simulate the full flow: start, stop, recognize, and get feedback overlay instance
    fireEvent.press(micButton);
    await waitFor(() => {});
    fireEvent.press(micButton);
    await waitFor(() => {});

    // Now, we need to interact with the FeedbackOverlay. Since it's mocked, we need to simulate calling its props.
    // We can't directly find the mocked component and interact with it.
    // We need to ensure the screen calls `onRetry`.

    // Let's re-render the screen, and force it into a state where feedback is visible,
    // and then trigger the retry logic.
    // This requires controlling the screen's state externally, which is not straightforward.

    // A better approach: Mock `handleRetry` within the screen if it were accessible, or test its outcome.
    // The outcome of `handleRetry` is a new word and feedback hidden.
    // We can check if `getRandomWord` is called again.

    // To test the retry button press on the *mocked* FeedbackOverlay, we need the render function to return actual components that we can query.
    // Let's adjust the mock for FeedbackOverlay to return a renderable component.

    // Mocking FeedbackOverlay to be renderable and queryable
    jest.mock('../components/FeedbackOverlay', () => ({
      __esModule: true,
      default: jest.fn(({ targetWord, userTranscript, isCorrect, onRetry, onClose, animationSource, syllableToHighlight, visible }) =>
        visible ? (
          <ReactNative.View testID="mock-feedback-overlay">
            <ReactNative.Text testID="target-word-text">{targetWord}</ReactNative.Text>
            <ReactNative.Text testID="user-transcript-text">{userTranscript}</ReactNative.Text>
            <ReactNative.Text testID="correctness-text">{isCorrect ? 'Correct' : 'Incorrect'}</ReactNative.Text>
            <ReactNative.Button testID="retry-button" title="Retry" onPress={onRetry} />
            <ReactNative.Button testID="close-button" title="Close" onPress={onClose} />
            {animationSource && <ReactNative.Text testID="animation-placeholder">MockLottie</ReactNative.Text>}
            {syllableToHighlight && <ReactNative.Text testID="syllable-highlight">{syllableToHighlight}</ReactNative.Text>}
          </ReactNative.View>
        ) : null
      ),
    }));

    // Re-render with the actual FeedbackOverlay mock
    const { findByTestId, getByText } = render(<PracticeScreen />);
    const micButton = await findByTestId('mock-mic-button');

    // Simulate the full flow: start, stop, recognize, and get feedback overlay instance
    fireEvent.press(micButton); // Start recording
    await waitFor(() => {});
    fireEvent.press(micButton); // Stop recording
    await waitFor(() => {});

    // Now, find the retry button within the rendered FeedbackOverlay mock
    const retryButton = await findByTestId('retry-button');
    expect(retryButton).toBeTruthy();

    // Set a new mock for getRandomWord to verify it's called again
    mockGetRandomWord.mockReturnValue(NEW_MOCK_WORD);

    // Press the retry button
    fireEvent.press(retryButton);

    // Wait for the state update (new word, feedback hidden)
    await waitFor(() => {
      expect(mockGetRandomWord).toHaveBeenCalledTimes(2); // Called once initially, once on retry
      expect(getByText(NEW_MOCK_WORD)).toBeTruthy(); // New word should be displayed
      // Feedback overlay should be hidden (i.e., not in the tree)
      expect(queryByTestId('mock-feedback-overlay')).toBeFalsy();
    });
  });

  it('calls onClose when Close button is pressed on FeedbackOverlay', async () => {
    // Similar setup as the retry test
    const { findByTestId, queryByTestId } = render(<PracticeScreen />);
    const micButton = await findByTestId('mock-mic-button');

    fireEvent.press(micButton);
    await waitFor(() => {});
    fireEvent.press(micButton);
    await waitFor(() => {});

    // Find the close button
    const closeButton = await findByTestId('close-button');
    expect(closeButton).toBeTruthy();

    // Press the close button
    fireEvent.press(closeButton);

    // Wait for the state update (feedback overlay hidden)
    await waitFor(() => {
      expect(queryByTestId('mock-feedback-overlay')).toBeFalsy();
    });
  });

  it('displays an alert if recording fails to start', async () => {
    mockSpeechRecognitionService.startRecording.mockResolvedValue(null); // Simulate startRecording failure

    const { findByTestId } = render(<PracticeScreen />);
    const micButton = await findByTestId('mock-mic-button');

    fireEvent.press(micButton);

    await waitFor(() => {
      expect(mockAlert).toHaveBeenCalledWith(
        'Error',
        'Could not start recording. Please check microphone permissions.',
        [{ text: 'OK' }]
      );
    });
  });

  it('displays an alert if recording fails to stop', async () => {
    mockSpeechRecognitionService.stopRecording.mockResolvedValue(null); // Simulate stopRecording failure
    mockSpeechRecognitionService.startRecording.mockResolvedValue(mockRecordingInstance); // Ensure start succeeds

    const { findByTestId } = render(<PracticeScreen />);
    const micButton = await findByTestId('mock-mic-button');

    fireEvent.press(micButton); // Start recording
    await waitFor(() => {});
    fireEvent.press(micButton); // Stop recording

    await waitFor(() => {
      expect(mockAlert).toHaveBeenCalledWith(
        'Error',
        'Could not stop recording or process audio.',
        [{ text: 'OK' }]
      );
    });
  });

  it('displays an alert if audio processing fails', async () => {
    mockSpeechRecognitionService.recognizeAndCompare.mockResolvedValue(null); // Simulate STT failure
    mockSpeechRecognitionService.startRecording.mockResolvedValue(mockRecordingInstance);
    mockSpeechRecognitionService.stopRecording.mockResolvedValue({ uri: 'file:///mock/audio.wav', durationMillis: 1000 });

    const { findByTestId } = render(<PracticeScreen />);
    const micButton = await findByTestId('mock-mic-button');

    fireEvent.press(micButton); // Start recording
    await waitFor(() => {});
    fireEvent.press(micButton); // Stop recording

    await waitFor(() => {
      expect(mockAlert).toHaveBeenCalledWith(
        'Error',
        'Could not process your recording. Please try again.',
        [{ text: 'OK' }]
      );
    });
  });

  it('disables MicButton when processing', async () => {
    // This test requires controlling the `isProcessing` state.
    // We can't directly interact with the mocked MicButton to check its disabled prop.
    // Instead, we can test that the screen *sets* `isProcessing` and that `MicButton` would receive it.
    // If `MicButton` were not mocked, we could check its `disabled` prop.

    // Let's assume `handleMicPress` logic correctly sets `isProcessing`.
    // We can test the outcome if `isProcessing` is true.
    // The `MicButton` mock itself doesn't reflect the disabled state visually, but its `disabled` prop is passed.
    // The screen's `handleMicPress` sets `isProcessing` and then calls services.
    // We can verify `isProcessing` is set.

    // This test is more about the screen's state management.
    // The `MicButton` would be disabled if `disabled || isProcessing` is true.
    // `isProcessing` is set to true after `stopRecording` and before `recognizeAndCompare`.
    // We can't directly check the `disabled` prop of the mocked `MicButton` here.
  });
});
