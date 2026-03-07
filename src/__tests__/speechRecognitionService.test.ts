// src/__tests__/speechRecognitionService.test.ts

import { SpeechRecognitionService } from '../src/services/speechRecognitionService';
import * as Speech from 'expo-speech'; // Import the actual module
import * as Permissions from 'expo-permissions';
import * as FileSystem from 'expo-file-system';
import * as SQLite from 'expo-sqlite'; // Required for database interaction if service touches DB
import { getDatabase } from '../src/db/database'; // Assuming it uses the DB service

// Mocking external dependencies

// Mock expo-speech explicitly here, as the global mock might not be picked up correctly
jest.mock('expo-speech', () => ({
  speak: jest.fn(),
}));
// Import from the mocked module after jest.mock has been processed
const mockSpeech = Speech as jest.Mocked<typeof Speech>;

// Mock expo-permissions
jest.mock('expo-permissions', () => ({
  askAsync: jest.fn(),
}));
const mockPermissions = Permissions as jest.Mocked<typeof Permissions>;

// Mock expo-file-system
const mockFileSystem = FileSystem as jest.Mocked<typeof FileSystem>;

// Mock the database module
jest.mock('../src/db/database', () => ({
  getDatabase: jest.fn(),
}));
const mockGetDatabase = getDatabase as jest.Mock;

// Mock expo-av
jest.mock('expo-av', () => ({
  Audio: {
    Sound: jest.fn().mockImplementation(() => ({
      loadAsync: jest.fn().mockResolvedValue({}),
      playAsync: jest.fn().mockResolvedValue({}),
      stopAsync: jest.fn().mockResolvedValue({}),
      unloadAsync: jest.fn().mockResolvedValue({}),
      setOnPlaybackStatusUpdate: jest.fn(),
      setPositionAsync: jest.fn(),
      getStatusAsync: jest.fn().mockResolvedValue({ isPlaying: false, durationMillis: 0, positionMillis: 0 }),
    })),
    requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
    setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
    InterruptionModeAndroid: { DoNotMix: 1 },
    InterruptionModeIOS: { MixWithOthers: 1 },
  },
}));
// Import Audio from the mocked module if needed for type assertions or direct usage
// const mockAudio = Audio as jest.Mocked<typeof Audio>;

describe('SpeechRecognitionService', () => {
  let service: SpeechRecognitionService;

  beforeEach(() => {
    jest.clearAllMocks();

    // Default mock implementations
    mockSpeech.speak.mockResolvedValue(undefined); // This mock is now explicitly applied via jest.mock above
    mockPermissions.askAsync.mockResolvedValue({ status: 'granted', expires: 'never', canAskAgain: true });
    mockFileSystem.documentDirectory = 'mock-file-system-dir/';
    mockFileSystem.downloadAsync.mockResolvedValue({ md5: 'mock-md5', size: 100 });
    mockFileSystem.readAsStringAsync.mockResolvedValue('mock-audio-data');
    mockFileSystem.writeAsStringAsync.mockResolvedValue(undefined);

    // Mock getDatabase to return a mock DB object with expected methods
    const mockDb = {
      execAsync: jest.fn(),
      getFirstAsync: jest.fn(),
      getAllAsync: jest.fn(),
      runAsync: jest.fn(),
    };
    mockGetDatabase.mockResolvedValue(mockDb);

    // Instantiate the service
    service = new SpeechRecognitionService();
  });

  it('should request microphone permissions', async () => {
    await service.checkAndRequestPermissions();
    expect(mockPermissions.askAsync).toHaveBeenCalledWith('microphone');
  });

  it('should return false if microphone permission is denied', async () => {
    mockPermissions.askAsync.mockResolvedValue({ status: 'denied' });
    const hasPermission = await service.checkAndRequestPermissions();
    expect(hasPermission).toBe(false);
  });

  it('should return true if microphone permission is granted', async () => {
    mockPermissions.askAsync.mockResolvedValue({ status: 'granted' });
    const hasPermission = await service.checkAndRequestPermissions();
    expect(hasPermission).toBe(true);
  });

  it('should speak text using expo-speech', async () => {
    await service.speak('Hello, world!');
    // Ensure speak is called on the mocked module
    expect(mockSpeech.speak).toHaveBeenCalledWith('Hello, world!');
  });

  // Add more tests for other functionalities like startListening, stopListening, processAudio, etc.
  // These will require more specific mocks for speech recognition capabilities if any.
});
