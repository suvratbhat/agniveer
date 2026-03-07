import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface LetterDropZoneProps {
    id: number; // Unique identifier for this drop zone (e.g., its index in the word)
    onDrop?: (zoneId: number, tileIndex: number) => void;
    width: number;
    height: number;
    backgroundColor?: string;
    borderColor?: string;
    borderWidth?: number;
    borderRadius?: number;
    position: { x: number; y: number };
}

const LetterDropZone: React.FC<LetterDropZoneProps> = ({
    id,
    onDrop,
    width,
    height,
    backgroundColor = '#e0e0e0',
    borderColor = '#9e9e9e',
    borderWidth = 2,
    borderRadius = 8,
    position,
}) => {
    // The parent (SpellingQuizScreen) will be responsible for checking if a dropped tile
    // lands within this zone's boundaries. This component simply renders the zone.
    // The onDrop prop is here for future extensibility or if a more direct interaction is needed.

    const zoneStyle = {
        width,
        height,
        backgroundColor,
        borderColor,
        borderWidth,
        borderRadius,
        position: 'absolute' as 'absolute',
        left: position.x,
        top: position.y,
    };

    return (
        <View style={[styles.dropZone, zoneStyle]}>
            {/* Optional: Display a placeholder or ID for debugging */}
            {/* <Text style={styles.zoneText}>{id}</Text> */}
        </View>
    );
};

const styles = StyleSheet.create({
    dropZone: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    zoneText: {
        fontSize: 12,
        color: '#757575',
    },
});

export default LetterDropZone;
