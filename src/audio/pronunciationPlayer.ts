// src/audio/pronunciationPlayer.ts
import { Audio } from 'expo-av';

let sound: Audio.Sound | null = null;
let isPlaying = false;
let playbackFinishedCallback: (() => void) | null = null;

export const setOnPlaybackFinishedListener = (callback: () => void) => {
    playbackFinishedCallback = callback;
};

export const playAudio = async (audioFilePath: string): Promise<boolean> => {
    if (!audioFilePath) {
        console.warn('No audio file path provided.');
        return false;
    }

    try {
        // Unload previous sound if any
        if (sound) {
            await sound.stopAsync(); // Stop current playback if any
            await sound.unloadAsync();
            sound = null;
            isPlaying = false;
            if (playbackFinishedCallback) playbackFinishedCallback(); // Reset animation if audio was playing
        }

        // Load new audio file
        console.log(`Attempting to load audio from: \${audioFilePath}`);
        const { sound: newSound, status } = await Audio.Sound.createAsync(
            { uri: audioFilePath }, // expo-av expects a URI
            { shouldPlay: false }
        );
        sound = newSound;

        if (status.isLoaded) {
            await sound.replayAsync();
            isPlaying = true;
            console.log(`Audio loaded and playing: \${audioFilePath}`);

            // Set listener for when playback finishes
            sound.setOnPlaybackStatusUpdate(async (playbackStatus) => {
                if (playbackStatus.didJustFinish && !playbackStatus.isLooping) {
                    console.log('Audio playback finished.');
                    isPlaying = false;
                    if (playbackFinishedCallback) {
                        playbackFinishedCallback();
                    }
                    // Clean up sound after finishing to free resources
                    // await sound?.unloadAsync();
                    // sound = null;
                }
            });
            return true;
        } else {
            console.error('Failed to load audio file:', audioFilePath, status);
            // Clean up if loading failed
            if (sound) await sound.unloadAsync();
            sound = null;
            isPlaying = false;
            return false;
        }
    } catch (error) {
        console.error('Error during audio playback:', error);
        // Ensure sound is cleaned up on error
        if (sound) {
            try {
                await sound.unloadAsync();
            } catch (cleanupError) {
                console.error('Error during cleanup after playback error:', cleanupError);
            }
        }
        sound = null;
        isPlaying = false;
        return false;
    }
};

export const stopAudioPlayback = async (): Promise<void> => {
    if (sound) {
        try {
            await sound.stopAsync();
            console.log('Audio playback stopped.');
        } catch (error) {
            console.error('Error stopping audio playback:', error);
        }
    }
    isPlaying = false;
    if (playbackFinishedCallback) playbackFinishedCallback(); // Reset animation on stop
    // Optionally unload sound here if you want to release resources immediately on stop
    // await sound?.unloadAsync();
    // sound = null;
};

export const isAudioPlaying = (): boolean => isPlaying;

export const unloadAudio = async (): Promise<void> => {
    if (sound) {
        try {
            await sound.unloadAsync();
            sound = null;
            isPlaying = false;
            console.log('Audio unloaded.');
        } catch (error) {
            console.error('Error unloading audio:', error);
        }
    }
};

// Set audio mode for background playback, interruption handling etc.
Audio.setAudioModeAsync({
    staysActiveToMode: Audio.InterruptionModeAndroid.DoNotMix, // Or DuckOthers, MixWithOthers
    playsInSilentModeIOS: true,
    allowsRecordingIOS: false,
    interruptionModeIOS: Audio.InterruptionModeIOS.MixWithOthers,
    interruptionModeAndroid: Audio.InterruptionModeAndroid.MixWithOthers,
    shouldDuckAndroid: false,
});
