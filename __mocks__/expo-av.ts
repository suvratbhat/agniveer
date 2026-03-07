/**
 * __mocks__/expo-av.ts
 * Manual mock for expo-av used during Jest tests.
 */

export const Audio = {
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
  InterruptionModeAndroid: {
    DoNotMix: 1,
  },
  InterruptionModeIOS: {
    MixWithOthers: 1,
  },
  PitchCorrectionQuality: {
    Max: 1,
  },
  PitchCorrectionAlgorithm: {
    Linear: 1,
  },
  AudioSetCategoryMode: {
    MixedPlayAndRecord: 1,
  },
  AudioSetCategoryOptions: {
    mixWithOthers: true,
  },
};
