
// src/__tests__/speechRecognitionService.test.ts
import * as Audio from 'expo-av/audio';
import * as FileSystem from 'expo-file-system';
import * as Speech from 'expo-speech';
import axios from 'axios';
import { Metaphone } from 'natural';

// Import the service functions to be tested
import speechRecognitionService, {
  requestMicPermission,
  startRecording,
  stopRecording,
  readAudioAsBase64,
  sendAudioToGoogleSTT,
  comparePhonetically,
  playTTS,
  recognizeAndCompare,
} from '../services/speechRecognitionService';

// Mocking external dependencies
// Mock expo-av
jest.mock('expo-av', () => ({
  Audio: {
    requestPermissionsAsync: jest.fn(),
    setAudioModeAsync: jest.fn(),
    RECORDING_OPTIONS_PRESET_HIGH_QUALITY: {},
    INTERRUPTION_MODE_ANDROID_DO_NOT_MIX: 1,
    INTERRUPTION_MODE_IOS_DO_NOT_MIX: 1,
  },
}));
const mockAudio = Audio as jest.Mocked<typeof Audio>;
const mockRecordingInstance = {
  prepareToRecordAsync: jest.fn(),
  startAsync: jest.fn(),
  stopAndUnarchiveAsync: jest.fn(),
  getURI: jest.fn(),
  durationMillis: 0, // Mock property if needed, though stopAndUnarchiveAsync doesn't directly return it
};

// Mock expo-file-system
jest.mock('expo-file-system', () => ({
  getInfoAsync: jest.fn(),
}));
const mockFileSystem = FileSystem as jest.Mocked<typeof FileSystem>;

// Mock expo-speech
jest.mock('expo-speech', () => ({
  speak: jest.fn(),
}));
const mockSpeech = Speech as jest.Mocked<typeof Speech>;

// Mock axios
jest.mock('axios');
const mockAxios = axios as jest.Mocked<typeof axios>;

// Mock natural
// Note: `natural` is not typically mocked like this if it's pure JS.
// We'll mock its specific method if needed, or assume it works.
// For Metaphone, we'll mock the static method's return value.
const mockMetaphoneProcess = jest.fn();
jest.mock('natural', () => ({
  Metaphone: {
    process: jest.fn().mockImplementation((str: string) => mockMetaphoneProcess(str)),
  },
}));

// Mock environment variables for API key (if needed for specific tests)
const originalEnv = process.env;

describe('SpeechRecognitionService', () => {
  // Clear mocks before each test
  beforeEach(() => {
    jest.clearAllMocks();

    // Reset mocks for specific functions
    mockAudio.Audio.requestPermissionsAsync.mockResolvedValue({ status: 'granted' });
    mockAudio.Audio.setAudioModeAsync.mockResolvedValue(undefined);
    mockRecordingInstance.prepareToRecordAsync.mockResolvedValue(undefined);
    mockRecordingInstance.startAsync.mockResolvedValue(undefined);
    mockRecordingInstance.stopAndUnarchiveAsync.mockResolvedValue(undefined);
    mockRecordingInstance.getURI.mockReturnValue('file:///mock/audio.wav');
    mockFileSystem.getInfoAsync.mockResolvedValue({ uri: 'file:///mock/audio.wav', size: 1024, exists: true, isDirectory: false, modificationTime: Date.now() });
    mockSpeech.speak.mockResolvedValue(undefined);
    mockAxios.post.mockResolvedValue({ data: {} }); // Default mock response for axios.post
    mockMetaphoneProcess.mockImplementation((str) => `METAPHONE_${str.toUpperCase()}`); // Default Metaphone mock

    // Spy on console.error and console.log to check for logging
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});

    // Restore original environment variables
    process.env = { ...originalEnv };
  });

  // Restore environment variables after all tests
  afterAll(() => {
    process.env = originalEnv;
  });

  describe('requestMicPermission', () => {
    it('should return true when permission is granted', async () => {
      mockAudio.Audio.requestPermissionsAsync.mockResolvedValue({ status: 'granted' });
      const granted = await requestMicPermission();
      expect(granted).toBe(true);
      expect(mockAudio.Audio.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    });

    it('should return false when permission is denied', async () => {
      mockAudio.Audio.requestPermissionsAsync.mockResolvedValue({ status: 'denied' });
      const granted = await requestMicPermission();
      expect(granted).toBe(false);
      expect(mockAudio.Audio.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    });
  });

  describe('startRecording', () => {
    it('should return a recording object if permission is granted and recording starts successfully', async () => {
      // Mock the Recording class constructor to return our mock instance
      (Audio.Recording as any) = jest.fn().mockImplementation(() => mockRecordingInstance);

      const recording = await startRecording();

      expect(mockAudio.Audio.requestPermissionsAsync).toHaveBeenCalledTimes(1);
      expect(mockRecordingInstance.prepareToRecordAsync).toHaveBeenCalledTimes(1);
      expect(mockRecordingInstance.startAsync).toHaveBeenCalledTimes(1);
      expect(recording).toBe(mockRecordingInstance);
    });

    it('should return null if microphone permission is not granted', async () => {
      mockAudio.Audio.requestPermissionsAsync.mockResolvedValue({ status: 'denied' });
      const recording = await startRecording();
      expect(recording).toBeNull();
      expect(mockAudio.Audio.requestPermissionsAsync).toHaveBeenCalledTimes(1);
      expect(mockRecordingInstance.prepareToRecordAsync).not.toHaveBeenCalled();
    });

    it('should return null and log an error if recording preparation fails', async () => {
      mockRecordingInstance.prepareToRecordAsync.mockRejectedValue(new Error('Preparation failed'));
      (Audio.Recording as any) = jest.fn().mockImplementation(() => mockRecordingInstance);

      const recording = await startRecording();

      expect(recording).toBeNull();
      expect(console.error).toHaveBeenCalledWith('Error starting recording:', expect.any(Error));
    });
  });

  describe('stopRecording', () => {
    it('should stop recording and return audio info', async () => {
      mockRecordingInstance.getURI.mockReturnValue('file:///mock/audio.wav');
      mockFileSystem.getInfoAsync.mockResolvedValue({ uri: 'file:///mock/audio.wav', size: 2048, exists: true, isDirectory: false, modificationTime: Date.now() });

      const audioInfo = await stopRecording(mockRecordingInstance);

      expect(mockRecordingInstance.stopAndUnarchiveAsync).toHaveBeenCalledTimes(1);
      expect(mockFileSystem.getInfoAsync).toHaveBeenCalledWith('file:///mock/audio.wav');
      expect(audioInfo).toEqual({ uri: 'file:///mock/audio.wav', durationMillis: 0 }); // Duration is mocked to 0 as per service implementation
    });

    it('should return null and log an error if recording object is null', async () => {
      const audioInfo = await stopRecording(null as any); // Casting to any to test null input
      expect(audioInfo).toBeNull();
      expect(console.error).toHaveBeenCalledWith('No recording object provided to stopRecording.');
    });

    it('should return null and log an error if stopping recording fails', async () => {
      mockRecordingInstance.stopAndUnarchiveAsync.mockRejectedValue(new Error('Stop failed'));
      const audioInfo = await stopRecording(mockRecordingInstance);
      expect(audioInfo).toBeNull();
      expect(console.error).toHaveBeenCalledWith('Error stopping recording:', expect.any(Error));
    });
  });

  describe('readAudioAsBase64', () => {
    it('should return base64 encoded audio string', async () => {
      const mockUri = 'file:///mock/audio.wav';
      const mockBase64 = 'SGVsbG8gd29ybGQ='; // Base64 for "Hello world"
      mockFileSystem.readAsStringAsync.mockResolvedValue(mockBase64);

      const base64Audio = await readAudioAsBase64(mockUri);

      expect(mockFileSystem.readAsStringAsync).toHaveBeenCalledWith(mockUri, { encoding: FileSystem.EncodingType.Base64 });
      expect(base64Audio).toBe(mockBase64);
    });

    it('should return null and log an error if reading audio fails', async () => {
      const mockUri = 'file:///mock/audio.wav';
      mockFileSystem.readAsStringAsync.mockRejectedValue(new Error('Read failed'));

      const base64Audio = await readAudioAsBase64(mockUri);

      expect(base64Audio).toBeNull();
      expect(console.error).toHaveBeenCalledWith('Error reading audio as base64:', expect.any(Error));
    });
  });

  describe('sendAudioToGoogleSTT', () => {
    const mockBase64Audio = 'somebase64data';
    const mockLanguageCode = 'en-US';

    it('should return mock response if API key is not configured', async () => {
      process.env.GOOGLE_STT_API_KEY = undefined; // Ensure it's not set
      const response = await sendAudioToGoogleSTT(mockBase64Audio, mockLanguageCode);

      expect(mockAxios.post).not.toHaveBeenCalled();
      expect(console.warn).toHaveBeenCalledWith('Google STT API key is not configured. Using mock response.');
      expect(response).toEqual({ results: [{ alternatives: [{ transcript: 'mocked word', confidence: 0.9 }] }] });
    });

    it('should call Google STT API and return data on success', async () => {
      process.env.GOOGLE_STT_API_KEY = 'MOCK_API_KEY';
      const mockApiResponse = {
        results: [{
          alternatives: [{ transcript: 'hello world', confidence: 0.95 }]
        }]
      };
      mockAxios.post.mockResolvedValue({ data: mockApiResponse });

      const response = await sendAudioToGoogleSTT(mockBase64Audio, mockLanguageCode);

      expect(mockAxios.post).toHaveBeenCalledTimes(1);
      expect(mockAxios.post).toHaveBeenCalledWith(
        'https://speech.googleapis.com/v1/speech:recognize?key=MOCK_API_KEY',
        {
          audio: { content: mockBase64Audio },
          config: {
            encoding: 'WAV', // Mime type converted to uppercase_underscore format
            sampleRateHertz: 16000,
            languageCode: 'en-US',
            enableAutomaticPunctuation: false,
          },
        },
        { headers: { 'Content-Type': 'application/json' } }
      );
      expect(response).toEqual(mockApiResponse);
    });

    it('should return null and log error if API call fails', async () => {
      process.env.GOOGLE_STT_API_KEY = 'MOCK_API_KEY';
      const mockErrorResponse = {
        error: { code: 400, message: 'Invalid audio format' }
      };
      mockAxios.post.mockRejectedValue({
        response: { data: mockErrorResponse, status: 400, statusText: 'Bad Request' },
        message: 'Request failed',
        isAxiosError: true,
      });

      const response = await sendAudioToGoogleSTT(mockBase64Audio, mockLanguageCode);

      expect(mockAxios.post).toHaveBeenCalledTimes(1);
      expect(response).toBeNull();
      expect(console.error).toHaveBeenCalledWith('Error calling Google STT API:', mockErrorResponse);
    });

    it('should handle non-Axios errors', async () => {
      process.env.GOOGLE_STT_API_KEY = 'MOCK_API_KEY';
      mockAxios.post.mockRejectedValue(new Error('Network error'));

      const response = await sendAudioToGoogleSTT(mockBase64Audio, mockLanguageCode);

      expect(mockAxios.post).toHaveBeenCalledTimes(1);
      expect(response).toBeNull();
      expect(console.error).toHaveBeenCalledWith('Unexpected error calling Google STT API:', expect.any(Error));
    });
  });

  describe('comparePhonetically', () => {
    it('should return isMatch: true and similarity: 1.0 for identical phonetic codes', () => {
      mockMetaphoneProcess.mockImplementation((str) => {
        if (str === 'target') return 'TRGT';
        if (str === 'target') return 'TRGT';
        return ''; // Should not happen in this test
      });
      const result = comparePhonetically('target', 'target');
      expect(result.isMatch).toBe(true);
      expect(result.similarity).toBe(1.0);
      expect(result.targetPhonetic).toBe('TRGT');
      expect(result.transcriptPhonetic).toBe('TRGT');
    });

    it('should return isMatch: false and similarity: 0.0 for different phonetic codes', () => {
      mockMetaphoneProcess.mockImplementation((str) => {
        if (str === 'target') return 'TRGT';
        if (str === 'other') return 'OTHR';
        return ''; // Should not happen
      });
      const result = comparePhonetically('other', 'target');
      expect(result.isMatch).toBe(false);
      expect(result.similarity).toBe(0.0);
      expect(result.targetPhonetic).toBe('TRGT');
      expect(result.transcriptPhonetic).toBe('OTHR');
    });

    it('should handle case insensitivity and trim whitespace', () => {
      mockMetaphoneProcess.mockImplementation((str) => {
        if (str.trim().toLowerCase() === 'Target') return 'TRGT';
        if (str.trim().toLowerCase() === ' targET ') return 'TRGT';
        return '';
      });
      const result = comparePhonetically(' targET ', 'Target');
      expect(result.isMatch).toBe(true);
      expect(result.similarity).toBe(1.0);
    });

    it('should handle empty strings', () => {
      mockMetaphoneProcess.mockReturnValue('');
      const result = comparePhonetically('', '');
      expect(result.isMatch).toBe(true); // Empty strings phonetically match
      expect(result.similarity).toBe(1.0);
      expect(result.targetPhonetic).toBe('');
      expect(result.transcriptPhonetic).toBe('');
    });
  });

  describe('playTTS', () => {
    it('should call Speech.speak with the provided word', async () => {
      const wordToSpeak = 'hello';
      await playTTS(wordToSpeak);
      expect(mockSpeech.speak).toHaveBeenCalledTimes(1);
      expect(mockSpeech.speak).toHaveBeenCalledWith(wordToSpeak);
    });
  });

  describe('recognizeAndCompare', () => {
    const mockTargetWord = 'hello';
    const mockLanguageCode = 'en-US';
    const mockBase64Audio = 'base64encodedaudio';
    const mockAudioUri = 'file:///mock/audio.wav';

    beforeEach(() => {
      // Mock internal calls that recognizeAndCompare makes
      jest.spyOn(speechRecognitionService as any, 'startRecording').mockResolvedValue(mockRecordingInstance);
      jest.spyOn(speechRecognitionService as any, 'stopRecording').mockResolvedValue({ uri: mockAudioUri, durationMillis: 5000 });
      jest.spyOn(speechRecognitionService as any, 'readAudioAsBase64').mockResolvedValue(mockBase64Audio);
      jest.spyOn(speechRecognitionService as any, 'sendAudioToGoogleSTT').mockResolvedValue({ results: [{ alternatives: [{ transcript: 'hello', confidence: 0.9 }] }] });
      jest.spyOn(speechRecognitionService as any, 'comparePhonetically').mockReturnValue({ isMatch: true, similarity: 1.0, targetPhonetic: 'HL', transcriptPhonetic: 'HL' });
      jest.spyOn(speechRecognitionService as any, 'playTTS').mockResolvedValue(undefined);
    });

    it('should return correct result on successful recognition and match', async () => {
      const result = await recognizeAndCompare(mockTargetWord, mockLanguageCode);

      expect(result).toEqual({
        isCorrect: true,
        confidence: 0.9,
        userTranscript: 'hello',
        phoneticMatch: { isMatch: true, similarity: 1.0, targetPhonetic: 'HL', transcriptPhonetic: 'HL' },
      });
      expect(speechRecognitionService.startRecording).toHaveBeenCalledTimes(1);
      expect(speechRecognitionService.stopRecording).toHaveBeenCalledTimes(1);
      expect(speechRecognitionService.readAudioAsBase64).toHaveBeenCalledWith(mockAudioUri);
      expect(speechRecognitionService.sendAudioToGoogleSTT).toHaveBeenCalledWith(mockBase64Audio, mockLanguageCode);
      expect(speechRecognitionService.comparePhonetically).toHaveBeenCalledWith('hello', mockTargetWord);
    });

    it('should return correct result on mismatch and play TTS', async () => {
      // Mocking specific behavior for this test case
      jest.spyOn(speechRecognitionService as any, 'sendAudioToGoogleSTT').mockResolvedValue({ results: [{ alternatives: [{ transcript: 'helo', confidence: 0.8 }] }] });
      jest.spyOn(speechRecognitionService as any, 'comparePhonetically').mockReturnValue({ isMatch: false, similarity: 0.5, targetPhonetic: 'HL', transcriptPhonetic: 'HL' }); // Forcing mismatch detection by comparePhonetically mock

      const result = await recognizeAndCompare(mockTargetWord, mockLanguageCode);

      expect(result?.isCorrect).toBe(false);
      expect(result?.userTranscript).toBe('helo');
      expect(speechRecognitionService.playTTS).toHaveBeenCalledWith(mockTargetWord); // Should play the target word for correction
    });

    it('should return null if startRecording fails', async () => {
      jest.spyOn(speechRecognitionService as any, 'startRecording').mockResolvedValue(null);

      const result = await recognizeAndCompare(mockTargetWord, mockLanguageCode);

      expect(result).toBeNull();
      expect(speechRecognitionService.stopRecording).not.toHaveBeenCalled();
      expect(speechRecognitionService.sendAudioToGoogleSTT).not.toHaveBeenCalled();
    });

    it('should return null if stopRecording fails', async () => {
      jest.spyOn(speechRecognitionService as any, 'stopRecording').mockResolvedValue(null);

      const result = await recognizeAndCompare(mockTargetWord, mockLanguageCode);

      expect(result).toBeNull();
      expect(speechRecognitionService.readAudioAsBase64).not.toHaveBeenCalled();
      expect(speechRecognitionService.sendAudioToGoogleSTT).not.toHaveBeenCalled();
    });

    it('should return null if readAudioAsBase64 fails', async () => {
      jest.spyOn(speechRecognitionService as any, 'readAudioAsBase64').mockResolvedValue(null);

      const result = await recognizeAndCompare(mockTargetWord, mockLanguageCode);

      expect(result).toBeNull();
      expect(speechRecognitionService.sendAudioToGoogleSTT).not.toHaveBeenCalled();
    });

    it('should return null if sendAudioToGoogleSTT fails', async () => {
      jest.spyOn(speechRecognitionService as any, 'sendAudioToGoogleSTT').mockResolvedValue(null);

      const result = await recognizeAndCompare(mockTargetWord, mockLanguageCode);

      expect(result).toBeNull();
      expect(speechRecognitionService.comparePhonetically).not.toHaveBeenCalled();
    });

    it('should return null if STT response is empty or malformed', async () => {
      const emptyResponse = { results: [] };
      const malformedResponse = { results: [{ alternatives: [] }] };

      jest.spyOn(speechRecognitionService as any, 'sendAudioToGoogleSTT').mockResolvedValueOnce(emptyResponse as any);
      let result = await recognizeAndCompare(mockTargetWord, mockLanguageCode);
      expect(result).toBeNull();
      expect(console.error).toHaveBeenCalledWith('STT API returned no valid results.');

      jest.spyOn(speechRecognitionService as any, 'sendAudioToGoogleSTT').mockResolvedValueOnce(malformedResponse as any);
      result = await recognizeAndCompare(mockTargetWord, mockLanguageCode);
      expect(result).toBeNull();
      expect(console.error).toHaveBeenCalledWith('STT API returned no valid results.');
    });

    it('should correctly identify an incorrect match based on confidence and phonetic match', async () => {
      // Scenario: Phonetics match, but confidence is low
      jest.spyOn(speechRecognitionService as any, 'sendAudioToGoogleSTT').mockResolvedValue({ results: [{ alternatives: [{ transcript: 'hello', confidence: 0.5 }] }] });
      jest.spyOn(speechRecognitionService as any, 'comparePhonetically').mockReturnValue({ isMatch: true, similarity: 1.0, targetPhonetic: 'HL', transcriptPhonetic: 'HL' });

      let result = await recognizeAndCompare(mockTargetWord, mockLanguageCode);
      expect(result?.isCorrect).toBe(false); // Confidence < 0.7

      // Scenario: Phonetics do not match
      jest.spyOn(speechRecognitionService as any, 'sendAudioToGoogleSTT').mockResolvedValue({ results: [{ alternatives: [{ transcript: 'world', confidence: 0.9 }] }] });
      jest.spyOn(speechRecognitionService as any, 'comparePhonetically').mockReturnValue({ isMatch: false, similarity: 0.0, targetPhonetic: 'HL', transcriptPhonetic: 'WRLD' });

      result = await recognizeAndCompare(mockTargetWord, mockLanguageCode);
      expect(result?.isCorrect).toBe(false); // isMatch is false
    });
  });
});
