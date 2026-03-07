// __tests__/pronunciationPlayer.test.ts
import { Audio } from 'expo-av';
import * as pronunciationPlayer from '../src/audio/pronunciationPlayer';

// Mock expo-av
jest.mock('expo-av', () => {
    const mockSound = {
        replayAsync: jest.fn(),
        stopAsync: jest.fn(),
        unloadAsync: jest.fn(),
        setOnPlaybackStatusUpdate: jest.fn(),
    };
    return {
        Audio: {
            Sound: {
                createAsync: jest.fn(() => {
                    return Promise.resolve({ sound: mockSound, status: { isLoaded: true } });
                }),
            },
            setAudioModeAsync: jest.fn(),
            InterruptionModeAndroid: { DoNotMix: 1 },
            InterruptionModeIOS: { MixWithOthers: 1 },
            AudioState: { INTERRUPTED: 1 }
        },
        mockSoundInstance: mockSound, // Expose mockSound for easier access in tests
    };
});

// Mock timers for animations if they were part of this module (they are not, they are in PronunciationButton)
// jest.useFakeTimers();

describe('pronunciationPlayer', () => {
    let mockSoundInstance: any;

    beforeEach(() => {
        // Clear mocks before each test
        jest.clearAllMocks();

        // Reset global state from pronunciationPlayer
        // This requires direct access or a way to reset it.
        // For simplicity, we'll assume the module's internal state is reset by jest.clearAllMocks
        // or by specific cleanup in tests.
        // If not, we'd need to export a reset function from pronunciationPlayer.

        // Get the mocked sound instance from the mock
        mockSoundInstance = (Audio.Sound as any).createAsync.mock.results[0]?.value.sound;

        // Ensure Audio.setAudioModeAsync is called
        expect(Audio.setAudioModeAsync).toHaveBeenCalledWith({
            staysActiveToMode: Audio.InterruptionModeAndroid.DoNotMix,
            playsInSilentModeIOS: true,
            allowsRecordingIOS: false,
            interruptionModeIOS: Audio.InterruptionModeIOS.MixWithOthers,
            interruptionModeAndroid: Audio.InterruptionModeAndroid.MixWithOthers,
            shouldDuckAndroid: false,
        });
    });

    it('playAudio should load and play audio successfully', async () => {
        const audioPath = 'assets/audio/test.mp3';
        const mockSound = {
            replayAsync: jest.fn(() => Promise.resolve()),
            stopAsync: jest.fn(() => Promise.resolve()),
            unloadAsync: jest.fn(() => Promise.resolve()),
            setOnPlaybackStatusUpdate: jest.fn(),
        };
        (Audio.Sound.createAsync as jest.Mock).mockResolvedValue({ sound: mockSound, status: { isLoaded: true } });

        const result = await pronunciationPlayer.playAudio(audioPath);

        expect(Audio.Sound.createAsync).toHaveBeenCalledWith({ uri: audioPath }, { shouldPlay: false });
        expect(mockSound.replayAsync).toHaveBeenCalled();
        expect(result).toBe(true);
        expect(pronunciationPlayer.isAudioPlaying()).toBe(true);
    });

    it('playAudio should return false and log error if audio fails to load', async () => {
        const audioPath = 'assets/audio/test.mp3';
        const mockSound = {
            replayAsync: jest.fn(() => Promise.resolve()),
            stopAsync: jest.fn(() => Promise.resolve()),
            unloadAsync: jest.fn(() => Promise.resolve()),
            setOnPlaybackStatusUpdate: jest.fn(),
        };
        // Simulate loading failure
        (Audio.Sound.createAsync as jest.Mock).mockResolvedValue({ sound: null, status: { isLoaded: false } });
        console.error = jest.fn(); // Mock console.error to check logs

        const result = await pronunciationPlayer.playAudio(audioPath);

        expect(Audio.Sound.createAsync).toHaveBeenCalledWith({ uri: audioPath }, { shouldPlay: false });
        expect(mockSound.replayAsync).not.toHaveBeenCalled();
        expect(result).toBe(false);
        expect(pronunciationPlayer.isAudioPlaying()).toBe(false);
        expect(console.error).toHaveBeenCalledWith('Failed to load audio file:', audioPath, { isLoaded: false });
    });

    it('playAudio should handle invalid audio path', async () => {
        const audioPath = ''; // Empty path
        console.warn = jest.fn(); // Mock console.warn

        const result = await pronunciationPlayer.playAudio(audioPath);

        expect(Audio.Sound.createAsync).not.toHaveBeenCalled();
        expect(result).toBe(false);
        expect(console.warn).toHaveBeenCalledWith('No audio file path provided.');
        expect(pronunciationPlayer.isAudioPlaying()).toBe(false);
    });

    it('stopAudioPlayback should stop the currently playing audio', async () => {
        const audioPath = 'assets/audio/test.mp3';
        const mockSound = {
            replayAsync: jest.fn(() => Promise.resolve()),
            stopAsync: jest.fn(() => Promise.resolve()),
            unloadAsync: jest.fn(() => Promise.resolve()),
            setOnPlaybackStatusUpdate: jest.fn(),
        };
        (Audio.Sound.createAsync as jest.Mock).mockResolvedValue({ sound: mockSound, status: { isLoaded: true } });

        await pronunciationPlayer.playAudio(audioPath); // Start playback
        expect(pronunciationPlayer.isAudioPlaying()).toBe(true);

        await pronunciationPlayer.stopAudioPlayback();

        expect(mockSound.stopAsync).toHaveBeenCalled();
        expect(pronunciationPlayer.isAudioPlaying()).toBe(false);
    });

    it('unloadAudio should unload the audio sound', async () => {
        const audioPath = 'assets/audio/test.mp3';
        const mockSound = {
            replayAsync: jest.fn(() => Promise.resolve()),
            stopAsync: jest.fn(() => Promise.resolve()),
            unloadAsync: jest.fn(() => Promise.resolve()),
            setOnPlaybackStatusUpdate: jest.fn(),
        };
        (Audio.Sound.createAsync as jest.Mock).mockResolvedValue({ sound: mockSound, status: { isLoaded: true } });

        await pronunciationPlayer.playAudio(audioPath); // Start playback
        expect(pronunciationPlayer.isAudioPlaying()).toBe(true);

        await pronunciationPlayer.unloadAudio();

        expect(mockSound.unloadAsync).toHaveBeenCalled();
        expect(pronunciationPlayer.isAudioPlaying()).toBe(false);
    });

    it('playAudio should unload previous sound before loading new one', async () => {
        const audioPath1 = 'assets/audio/test1.mp3';
        const audioPath2 = 'assets/audio/test2.mp3';

        const mockSound1 = {
            replayAsync: jest.fn(() => Promise.resolve()),
            stopAsync: jest.fn(() => Promise.resolve()),
            unloadAsync: jest.fn(() => Promise.resolve()),
            setOnPlaybackStatusUpdate: jest.fn(),
        };
        const mockSound2 = {
            replayAsync: jest.fn(() => Promise.resolve()),
            stopAsync: jest.fn(() => Promise.resolve()),
            unloadAsync: jest.fn(() => Promise.resolve()),
            setOnPlaybackStatusUpdate: jest.fn(),
        };

        (Audio.Sound.createAsync as jest.Mock)
            .mockResolvedValueOnce({ sound: mockSound1, status: { isLoaded: true } })
            .mockResolvedValueOnce({ sound: mockSound2, status: { isLoaded: true } });

        await pronunciationPlayer.playAudio(audioPath1);
        expect(mockSound1.replayAsync).toHaveBeenCalled();

        await pronunciationPlayer.playAudio(audioPath2);
        expect(mockSound1.unloadAsync).toHaveBeenCalled(); // Previous sound should be unloaded
        expect(mockSound2.replayAsync).toHaveBeenCalled(); // New sound should be played
    });

    it('playAudio should call setOnPlaybackFinishedListener when audio is loaded', async () => {
        const audioPath = 'assets/audio/test.mp3';
        const mockSound = {
            replayAsync: jest.fn(() => Promise.resolve()),
            stopAsync: jest.fn(() => Promise.resolve()),
            unloadAsync: jest.fn(() => Promise.resolve()),
            setOnPlaybackStatusUpdate: jest.fn(),
        };
        (Audio.Sound.createAsync as jest.Mock).mockResolvedValue({ sound: mockSound, status: { isLoaded: true } });

        await pronunciationPlayer.playAudio(audioPath);
        expect(mockSound.setOnPlaybackStatusUpdate).toHaveBeenCalled();
    });

    it('setOnPlaybackFinishedListener should trigger callback on audio finish', async () => {
        const audioPath = 'assets/audio/test.mp3';
        const mockCallback = jest.fn();
        pronunciationPlayer.setOnPlaybackFinishedListener(mockCallback);

        const mockSound = {
            replayAsync: jest.fn(() => Promise.resolve()),
            stopAsync: jest.fn(() => Promise.resolve()),
            unloadAsync: jest.fn(() => Promise.resolve()),
            setOnPlaybackStatusUpdate: jest.fn((callback) => {
                // Simulate callback firing
                callback({ didJustFinish: true, isLooping: false });
            }),
        };
        (Audio.Sound.createAsync as jest.Mock).mockResolvedValue({ sound: mockSound, status: { isLoaded: true } });

        await pronunciationPlayer.playAudio(audioPath);

        expect(mockCallback).toHaveBeenCalled();
    });

    it('stopAudioPlayback should call the playback finished listener', async () => {
        const audioPath = 'assets/audio/test.mp3';
        const mockCallback = jest.fn();
        pronunciationPlayer.setOnPlaybackFinishedListener(mockCallback);

        const mockSound = {
            replayAsync: jest.fn(() => Promise.resolve()),
            stopAsync: jest.fn(() => Promise.resolve()),
            unloadAsync: jest.fn(() => Promise.resolve()),
            setOnPlaybackStatusUpdate: jest.fn(),
        };
        (Audio.Sound.createAsync as jest.Mock).mockResolvedValue({ sound: mockSound, status: { isLoaded: true } });

        await pronunciationPlayer.playAudio(audioPath);
        await pronunciationPlayer.stopAudioPlayback();

        expect(mockCallback).toHaveBeenCalled(); // Should be called on stop too
    });

    it('playAudio should handle playback interruption gracefully', async () => {
        const audioPath = 'assets/audio/test.mp3';
        const mockSound = {
            replayAsync: jest.fn(() => Promise.resolve()),
            stopAsync: jest.fn(() => Promise.resolve()),
            unloadAsync: jest.fn(() => Promise.resolve()),
            setOnPlaybackStatusUpdate: jest.fn(),
        };
        (Audio.Sound.createAsync as jest.Mock).mockResolvedValue({ sound: mockSound, status: { isLoaded: true } });
        console.error = jest.fn();

        // Simulate an error during replayAsync
        mockSound.replayAsync.mockRejectedValue(new Error('Playback failed'));

        const result = await pronunciationPlayer.playAudio(audioPath);

        expect(result).toBe(false);
        expect(console.error).toHaveBeenCalledWith('Error during audio playback:', expect.any(Error));
        expect(mockSound.unloadAsync).toHaveBeenCalled(); // Ensure cleanup
    });

    it('stopAudioPlayback should not throw error if no sound is loaded', async () => {
        // Ensure no sound is loaded initially
        await pronunciationPlayer.unloadAudio(); // Call unload to ensure state is clear

        await expect(pronunciationPlayer.stopAudioPlayback()).resolves.toBeUndefined();
        expect(pronunciationPlayer.isAudioPlaying()).toBe(false);
    });
});
