// __tests__/PronunciationButton.test.ts
import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import PronunciationButton from '../src/components/PronunciationButton';
import * as pronunciationPlayer from '../src/audio/pronunciationPlayer';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    withRepeat,
    Easing,
    cancelAnimation,
} from 'react-native-reanimated';

// Mock react-native-reanimated
jest.mock('react-native-reanimated', () => {
    const Reanimated = require('react-native-reanimated/mock');

    // Mock useSharedValue to return a mock object with a value property and manipulators
    Reanimated.useSharedValue = jest.fn((initialValue) => ({
        value: initialValue,
    }));

    // Mock useAnimatedStyle to return a style object
    Reanimated.useAnimatedStyle = jest.fn((styleFn) => {
        // Call the style function with mock shared values
        const mockSharedValue = Reanimated.useSharedValue(0);
        const mockAnimatedStyle = styleFn ? styleFn() : {}; // Execute style function if provided
        return mockAnimatedStyle; // Return a dummy style object
    });

    // Mock animation functions to be identity functions or no-ops
    Reanimated.withTiming = jest.fn((value, config, callback) => {
        // In a real scenario, you might simulate the timing, but for testing
        // the component's logic, just returning a value or a promise is often enough.
        // For now, let's make it a no-op that resolves.
        return Promise.resolve();
    });
    Reanimated.withRepeat = jest.fn((value, times, autoreverse, config) => {
        // No-op
        return { /* mock animation value */ };
    });
    Reanimated.Easing = {
        inOut: jest.fn(() => ({})), // Mock Easing.inOut
    };
    Reanimated.cancelAnimation = jest.fn();

    return Reanimated;
});

// Mock pronunciationPlayer functions
jest.mock('../src/audio/pronunciationPlayer', () => ({
    playAudio: jest.fn(),
    stopAudioPlayback: jest.fn(),
    isAudioPlaying: jest.fn(),
    setOnPlaybackFinishedListener: jest.fn(),
    unloadAudio: jest.fn(),
}));

describe('PronunciationButton', () => {
    const mockAudioPath = 'assets/audio/word1.mp3';
    const mockSize = 50;

    beforeEach(() => {
        jest.clearAllMocks();
        // Default mocks for pronunciationPlayer functions
        (pronunciationPlayer.playAudio as jest.Mock).mockResolvedValue(true);
        (pronunciationPlayer.stopAudioPlayback as jest.Mock).mockResolvedValue(undefined);
        (pronunciationPlayer.isAudioPlaying as jest.Mock).mockReturnValue(false);
        (pronunciationPlayer.setOnPlaybackFinishedListener as jest.Mock).mockImplementation((callback) => {
            // Store the callback to be able to simulate its execution later if needed
            // For now, it's sufficient that it's called.
        });
        (pronunciationPlayer.unloadAudio as jest.Mock).mockResolvedValue(undefined);

        // Mock Reanimated's useSharedValue to return a simple object
        // We need to ensure that animationValue.value can be set and read.
        const mockSharedValue = { value: 0 };
        (Animated.useSharedValue as jest.Mock).mockReturnValue(mockSharedValue);
        // Mock useAnimatedStyle to return a dummy style object
        (Animated.useAnimatedStyle as jest.Mock).mockReturnValue({ transform: [{ scale: 1 }], opacity: 1 });
        // Mock withTiming and withRepeat to be no-ops for component logic tests
        (Animated.withTiming as jest.Mock).mockReturnValue(Promise.resolve());
        (Animated.withRepeat as jest.Mock).mockReturnValue({}); // Represents an animated value
        (Animated.Easing.inOut as jest.Mock).mockReturnValue({});
        (Animated.cancelAnimation as jest.Mock).mockClear();
    });

    it('renders correctly with audioPath', () => {
        const { getByText } = render(<PronunciationButton audioPath={mockAudioPath} size={mockSize} />);
        expect(getByText('🔊')).toBeTruthy();
    });

    it('renders disabled if no audioPath is provided', () => {
        const { getByText } = render(<PronunciationButton audioPath={null} size={mockSize} />);
        const button = getByText('🔊').parentNode.parentNode; // Navigate up to TouchableOpacity
        // @ts-ignore // Type assertion for testing purposes
        expect(button.props.disabled).toBe(true);
    });

    it('calls playAudio when tapped and audio is not playing', async () => {
        const { getByText } = render(<PronunciationButton audioPath={mockAudioPath} size={mockSize} />);
        const button = getByText('🔊').parentNode.parentNode; // TouchableOpacity

        fireEvent.press(button);

        await waitFor(() => {
            expect(pronunciationPlayer.playAudio).toHaveBeenCalledWith(mockAudioPath);
            expect(Animated.withRepeat).toHaveBeenCalled(); // Animation should start
            expect(Animated.cancelAnimation).not.toHaveBeenCalled(); // Should not cancel animation
        });
    });

    it('calls stopAudioPlayback and playAudio when tapped if audio is already playing', async () => {
        (pronunciationPlayer.isAudioPlaying as jest.Mock).mockReturnValue(true); // Simulate audio is playing
        (pronunciationPlayer.playAudio as jest.Mock).mockClear(); // Clear previous mock call

        const { getByText } = render(<PronunciationButton audioPath={mockAudioPath} size={mockSize} />);
        const button = getByText('🔊').parentNode.parentNode; // TouchableOpacity

        fireEvent.press(button);

        await waitFor(() => {
            expect(pronunciationPlayer.stopAudioPlayback).toHaveBeenCalled();
            expect(pronunciationPlayer.playAudio).toHaveBeenCalledWith(mockAudioPath); // Should still play the new audio
            expect(Animated.cancelAnimation).toHaveBeenCalled(); // Animation should be cancelled and restarted
            expect(Animated.withRepeat).toHaveBeenCalled(); // Animation should restart
        });
    });

    it('does not call playAudio if audioPath is null', async () => {
        const { getByText } = render(<PronunciationButton audioPath={null} size={mockSize} />);
        const button = getByText('🔊').parentNode.parentNode; // TouchableOpacity

        fireEvent.press(button);

        await waitFor(() => {
            expect(pronunciationPlayer.playAudio).not.toHaveBeenCalled();
        });
    });

    it('handles failure of playAudio by not starting animation', async () => {
        (pronunciationPlayer.playAudio as jest.Mock).mockResolvedValue(false); // Simulate playAudio failure

        const { getByText } = render(<PronunciationButton audioPath={mockAudioPath} size={mockSize} />);
        const button = getByText('🔊').parentNode.parentNode; // TouchableOpacity

        fireEvent.press(button);

        await waitFor(() => {
            expect(pronunciationPlayer.playAudio).toHaveBeenCalledWith(mockAudioPath);
            expect(Animated.withRepeat).not.toHaveBeenCalled(); // Animation should NOT start
        });
    });

    it('calls stopAudioPlayback when audio playback finishes', async () => {
        // Simulate the playback finishing callback being triggered
        const mockSetListener = jest.fn((callback) => {
            // Manually call the callback provided by the button component
            callback();
        });
        (pronunciationPlayer.setOnPlaybackFinishedListener as jest.Mock).mockImplementation(mockSetListener);

        const { getByText, unmount } = render(<PronunciationButton audioPath={mockAudioPath} size={mockSize} />);
        const button = getByText('🔊').parentNode.parentNode; // TouchableOpacity

        fireEvent.press(button); // Start playback

        // Simulate the audio finishing by calling the callback registered by the button
        // The mock implementation of setOnPlaybackFinishedListener will call it.
        // We need to wait for the async operations within the button's useEffect or handlePress
        // to complete first.

        await waitFor(() => {
            // Check if the listener was set
            expect(pronunciationPlayer.setOnPlaybackFinishedListener).toHaveBeenCalled();
        });

        // The mock for setOnPlaybackFinishedListener directly calls the callback,
        // so we just need to wait for the effects to settle.
        await waitFor(() => {
            // Check if stopAudioPlayback was called by the playback finished listener
            expect(pronunciationPlayer.stopAudioPlayback).toHaveBeenCalled();
            // Check if animation was stopped
            expect(Animated.cancelAnimation).toHaveBeenCalled();
            // Check if the component's internal animation state is reset (if it were directly tested)
        });
    });

    it('cleans up audio on unmount', async () => {
        const { unmount } = render(<PronunciationButton audioPath={mockAudioPath} size={mockSize} />);

        unmount();

        await waitFor(() => {
            expect(pronunciationPlayer.stopAudioPlayback).toHaveBeenCalled();
            expect(pronunciationPlayer.unloadAudio).toHaveBeenCalled(); // Check if unloadAudio is also called
        });
    });

    it('handles pressing the button again after audio finished', async () => {
        // Simulate initial play
        (pronunciationPlayer.playAudio as jest.Mock).mockResolvedValueOnce(true); // First play success
        (pronunciationPlayer.isAudioPlaying as jest.Mock).mockReturnValue(false); // Initially not playing

        const { getByText } = render(<PronunciationButton audioPath={mockAudioPath} size={mockSize} />);
        const button = getByText('🔊').parentNode.parentNode; // TouchableOpacity

        // First press
        fireEvent.press(button);
        await waitFor(() => expect(pronunciationPlayer.playAudio).toHaveBeenCalledWith(mockAudioPath));

        // Simulate audio finishing and listener resetting animation
        (pronunciationPlayer.isAudioPlaying as jest.Mock).mockReturnValue(false); // Audio is now not playing
        // Simulate the callback for audio finish (this would be called by the player)
        // The mock setOnPlaybackFinishedListener handles this by calling the callback.
        // We don't need to manually trigger it here if the mock is set up correctly.

        // Simulate a second press
        (pronunciationPlayer.playAudio as jest.Mock).mockClear(); // Clear previous calls
        (pronunciationPlayer.playAudio as jest.Mock).mockResolvedValueOnce(true); // Second play success

        fireEvent.press(button);

        await waitFor(() => {
            expect(pronunciationPlayer.playAudio).toHaveBeenCalledWith(mockAudioPath); // Should play again
            expect(pronunciationPlayer.stopAudioPlayback).not.toHaveBeenCalled(); // Should not stop if it wasn't playing
            expect(Animated.cancelAnimation).toHaveBeenCalled(); // Animation might reset/restart
            expect(Animated.withRepeat).toHaveBeenCalled(); // Animation restarts
        });
    });
});
