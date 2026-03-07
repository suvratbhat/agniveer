// src/components/ExampleCard.tsx

import React from 'react';
import { View, Text, StyleSheet, PixelRatio, Linking } from 'react-native';

interface ExampleCardProps {
  sentence: string;
  highlightWord?: string; // The specific word in the sentence to highlight
}

const ExampleCard: React.FC<ExampleCardProps> = ({ sentence, highlightWord }) => {
  const fontScale = PixelRatio.getFontScale();
  // Base font size for example sentences
  const baseFontSize = 18;
  const scaledFontSize = baseFontSize / fontScale;

  // Function to render the sentence with the highlighted word
  const renderSentence = () => {
    if (!highlightWord || !sentence.includes(highlightWord)) {
      // If no highlight word or it's not in the sentence, render as plain text
      return (
        <Text style={[styles.sentenceText, { fontSize: scaledFontSize }]}>
          {sentence}
        </Text>
      );
    }

    // Split the sentence by the highlight word to create segments
    const parts = sentence.split(highlightWord);

    return (
      <Text style={[styles.sentenceText, { fontSize: scaledFontSize }]}>
        {parts.map((part, index) => (
          <React.Fragment key={index}>
            {part}
            {/* Render the highlighted word if it's not the last part */}
            {index < parts.length - 1 && (
              <Text style={[styles.highlightedWord, { fontSize: scaledFontSize }]}>
                {highlightWord}
              </Text>
            )}
          </React.Fragment>
        ))}
      </Text>
    );
  };

  // Basic handling for potential links within sentences (e.g., for external resources, though unlikely here)
  const handlePress = (url: string) => {
    Linking.canOpenURL(url).then(supported => {
      if (supported) {
        Linking.openURL(url);
      } else {
        console.warn(`Cannot handle URL: ${url}`);
      }
    });
  };

  return (
    <View style={styles.container}>
      {renderSentence()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginVertical: 8,
    marginHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3, // For Android shadow
  },
  sentenceText: {
    color: '#444',
    lineHeight: 24, // Adjust for readability
  },
  highlightedWord: {
    fontWeight: 'bold',
    color: '#007AFF', // A common blue for highlighting
  },
});

export default ExampleCard;
