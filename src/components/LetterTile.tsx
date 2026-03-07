import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import Animated, {
    useAnimatedGestureHandler,
    useSharedValue,
    useAnimatedStyle,
    runOnJS,
} from 'react-native-reanimated';

const AnimatedPanGestureHandler = Animated.createAnimatedComponent(PanGestureHandler);

interface LetterTileProps {
    letter: string;
    index: number; // To uniquely identify the tile, useful for state management
    onDragEnd: (index: number, newPosition: { x: number; y: number }) => void;
    initialPosition: { x: number; y: number };
    disabled?: boolean;
}

const LetterTile: React.FC<LetterTileProps> = ({
    letter,
    index,
    onDragEnd,
    initialPosition,
    disabled = false,
}) => {
    const translateX = useSharedValue(initialPosition.x);
    const translateY = useSharedValue(initialPosition.y);
    const isDragging = useSharedValue(false);

    const gestureHandler = useAnimatedGestureHandler({
        onStart: (_, ctx: any) => {
            if (disabled) return;
            ctx.startX = translateX.value;
            ctx.startY = translateY.value;
            isDragging.value = true;
        },
        onActive: (event, ctx: any) => {
            if (disabled) return;
            translateX.value = ctx.startX + event.translationX;
            translateY.value = ctx.startY + event.translationY;
        },
        onEnd: (event, ctx: any) => {
            if (disabled) return;
            // Calculate final position
            const finalX = ctx.startX + event.translationX;
            const finalY = ctx.startY + event.translationY;
            
            // Call the onDragEnd callback with the tile's original index and new position
            runOnJS(onDragEnd)(index, { x: finalX, y: finalY });
            
            // Reset drag state
            isDragging.value = false;

            // Snap back to initial position or stay if dropped in a valid zone (handled by parent)
            // For now, let's assume it snaps back if not dropped in a zone.
            // If dropped in a zone, the parent will update its position.
            // This logic might need adjustment based on LetterDropZone interaction.
            // For a simple MVP, let's assume parent updates position.
            // If parent doesn't 'catch' it, it will visually snap back.
            // If it IS caught, the parent will set its position directly.
            // For now, let's animate back to initialPosition to reset if not "caught"
            // This part is tricky and depends heavily on how the drop zones work.
            // For a robust solution, the parent should manage the final settled position.
            // For this initial version, let's allow it to stay where it is dropped, and
            // the parent will handle snapping/placement.
            // If not placed, we'll need a mechanism to snap back.
            // Let's defer snapping back until we have the drop zone.
        },
    });

    const animatedStyle = useAnimatedStyle(() => {
        return {
            transform: [
                { translateX: translateX.value },
                { translateY: translateY.value },
            ],
            zIndex: isDragging.value ? 10 : 1, // Bring to front when dragging
        };
    });

    const tileStyle = {
        backgroundColor: disabled ? '#ccc' : '#2196F3', // Gray when disabled
    };

    return (
        <AnimatedPanGestureHandler {...{ gestureHandler }}>
            <Animated.View style={[styles.tile, animatedStyle, tileStyle]}>
                <Text style={styles.letter}>{letter}</Text>
            </Animated.View>
        </AnimatedPanGestureHandler>
    );
};

const styles = StyleSheet.create({
    tile: {
        width: 50,
        height: 50,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        margin: 5,
        elevation: 5, // for Android shadow
        shadowColor: '#000', // for iOS shadow
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    letter: {
        fontSize: 24,
        fontWeight: 'bold',
        color: 'white',
    },
});

export default LetterTile;
