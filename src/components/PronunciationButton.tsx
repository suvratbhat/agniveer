// src/components/PronunciationButton.tsx
import React, { useState, useEffect, useRef } from 'react';
import { TouchableOpacity, StyleSheet, View, Text } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withTiming,
    withRepeat,
    Easing,
    cancelAnimation,
} from 'react-native-reanimated';
import { playAudio, stopAudioPlayback, isAudioPlaying, setOnPlaybackFinishedListener, unloadAudio } from '../audio/pronunciationPlayer';

interface PronunciationButtonProps {
    audioPath: string | null | undefined;
    size?: number; // Diameter of the button
    onPlaybackPress?: () => void; // Optional callback when press is initiated
}

const PronunciationButton: React.FC<PronunciationButtonProps> = ({ audioPath, size = 50, onPlaybackPress }) => {
    const [isAnimating, setIsAnimating] = useState(false);
    const animationValue = useSharedValue(0);

    const animatedStyle = useAnimatedStyle(() => {
        return {
            transform: [{ scale: animationValue.value === 0 ? 1 : 1 + animationValue.value * 0.3 }], // Scale up when playing
            opacity: animationValue.value === 0 ? 0.7 : 1, // Fade in/out effect
        };
    });

    const startAnimation = () => {
        animationValue.value = withRepeat(
            withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
            -1, // Repeat indefinitely
            false
        );
        setIsAnimating(true);
    };

    const stopAnimation = () => {
        cancelAnimation(animationValue); // Cancel any ongoing animation
        animationValue.value = withTiming(0, { duration: 300 }, () => {
            setIsAnimating(false);
        });
    };

    const handlePress = async () => {
        if (!audioPath) {
            console.warn('No audio path available to play.');
            return;
        }

        if (onPlaybackPress) {
            onPlaybackPress(); // Notify parent component
        }

        if (isAudioPlaying()) {
            // If audio is already playing, stop it and reset animation
            await stopAudioPlayback();
            stopAnimation();
        } else {
            // Play new audio
            const success = await playAudio(audioPath);
            if (success) {
                startAnimation();
            } else {
                console.error('Failed to play audio.');
                // Optionally show an error message or shake animation
            }
        }
    };

    useEffect(() => {
        // Listener to reset animation when audio finishes naturally
        setOnPlaybackFinishedListener(() => {
            stopAnimation();
        });

        // Cleanup audio on component unmount
        return () => {
            // This cleanup might be too aggressive if the player is global.
            // Consider if unloading here is appropriate or if a global unload is better.
            // For a button, it might be fine to keep audio loaded but stop playback.
            // Let's focus on stopping playback and resetting animation for now.
             stopAudioPlayback(); // Ensure audio is stopped when component unmounts
             stopAnimation(); // Reset animation
             // unloadAudio(); // Uncomment if you want to fully unload when button unmounts
        };
    }, []);

    // Determine if the button should be disabled
    const isDisabled = !audioPath || isAnimating;

    return (
        <TouchableOpacity
            style={[styles.button, { width: size, height: size, borderRadius: size / 2 }]}
            onPress={handlePress}
            disabled={isDisabled}
            activeOpacity={0.7}
        >
            <Animated.View style={[styles.animatedWave, animatedStyle]}>
                {/* This View is styled by animatedStyle */}
            </Animated.View>
            <View style={styles.iconContainer}>
                {/* You can use an icon library here, or a simple text */}
                <Text style={styles.iconText}>🔊</Text>
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    button: {
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#007AFF', // Blue color, adjust as needed
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 2,
        elevation: 5, // for Android
    },
    animatedWave: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 50, // Should match button radius
        backgroundColor: 'rgba(0, 122, 255, 0.3)', // Semi-transparent blue
    },
    iconContainer: {
        position: 'absolute',
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconText: {
        fontSize: 24, // Adjust icon size as needed
        color: '#fff',
    },
});

export default PronunciationButton;
