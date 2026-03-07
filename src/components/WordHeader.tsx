// src/components/WordHeader.tsx

import React from 'react';
import { View, Text, StyleSheet, PixelRatio } from 'react-native';

interface WordHeaderProps {
  word: string;
}

const WordHeader: React.FC<WordHeaderProps> = ({ word }) => {
  const fontScale = PixelRatio.getFontScale();
  // Adjust base font size and scale it. A larger base font size for the header.
  const baseFontSize = 36;
  const scaledFontSize = baseFontSize / fontScale;

  return (
    <View style={styles.container}>
      <Text style={[styles.wordText, { fontSize: scaledFontSize }]}>
        {word}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f0f0', // Light background for header separation
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  wordText: {
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
});

export default WordHeader;
