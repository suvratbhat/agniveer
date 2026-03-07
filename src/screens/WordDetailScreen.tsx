// src/screens/WordDetailScreen.tsx

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  PixelRatio,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router'; // Assuming Stack navigator for transitions
import { wordRepository, Word, Example } from '../db/wordRepository'; // Import repository and interfaces
import WordHeader from '../components/WordHeader'; // Import custom header component
import ExampleCard from '../components/ExampleCard'; // Import custom example card component

// Get screen dimensions for responsive scaling
const { width: screenWidth } = Dimensions.get('window');

const WordDetailScreen: React.FC = () => {
  // Get wordId from route parameters
  const { wordId } = useLocalSearchParams<{ wordId: string }>();
  const [wordData, setWordData] = useState<{ word: Word; examples: Example[] } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fontScale = PixelRatio.getFontScale();
  const baseFontSize = 16; // Base font size for general text on the screen
  const scaledFontSize = baseFontSize / fontScale;

  useEffect(() => {
    const fetchWordDetails = async () => {
      if (!wordId) {
        setError('No word ID provided.');
        setIsLoading(false);
        return;
      }

      try {
        const id = parseInt(wordId, 10);
        if (isNaN(id)) {
          setError('Invalid word ID format.');
          setIsLoading(false);
          return;
        }

        const data = await wordRepository.getWordWithExamples(id);
        if (data) {
          setWordData(data);
        } else {
          setError('Word not found.');
        }
      } catch (err) {
        console.error('Error fetching word details:', err);
        setError('Failed to load word details.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchWordDetails();

    // Cleanup function to close DB connection when component unmounts
    return () => {
      //wordRepository.close(); // Depending on app lifecycle, might not be needed here if managed globally
    };
  }, [wordId]);

  // Font scaling helper
  const getScaledFontSize = (baseSize: number) => {
    return baseSize / fontScale;
  };

  // Placeholder for animated entry transitions. expo-router Stack navigator typically handles this.
  // You might configure specific transitions in your App.router.js or _layout.tsx
  // Example: <Stack.Screen options={{ animation: 'fade' }} />

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: '#f8f8f8' }]}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={[styles.loadingText, { fontSize: getScaledFontSize(18) }]}>Loading word...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.centered, { backgroundColor: '#f8f8f8' }]}>
        <Text style={[styles.errorText, { fontSize: getScaledFontSize(18) }]}>Error:</Text>
        <Text style={[styles.errorText, { fontSize: getScaledFontSize(16) }]}>{error}</Text>
      </View>
    );
  }

  if (!wordData) {
    // Should ideally not happen if error is set, but as a fallback
    return (
      <View style={[styles.centered, { backgroundColor: '#f8f8f8' }]}>
        <Text style={[styles.errorText, { fontSize: getScaledFontSize(18) }]}>Word not found.</Text>
      </View>
    );
  }

  const { word, examples } = wordData;

  return (
    <View style={styles.screenContainer}>
      {/* Stack.Screen options can be used here if not set in _layout.tsx */}
      <Stack.Screen
        options={{
          title: word.word, // Set screen title to the word itself
          // Add animation options here if needed and not configured globally
          // animation: 'slide_from_right',
        }}
      />

      <ScrollView contentContainerStyle={styles.scrollViewContent}>
        <WordHeader word={word.word} />

        <View style={styles.meaningContainer}>
          <Text style={[styles.meaningLabel, { fontSize: getScaledFontSize(20) }]}>Meaning:</Text>
          <Text style={[styles.meaningText, { fontSize: getScaledFontSize(16) }]}>
            {word.meaning}
          </Text>
        </View>

        {examples && examples.length > 0 ? (
          <View style={styles.examplesContainer}>
            <Text style={[styles.examplesLabel, { fontSize: getScaledFontSize(22) }]}>Examples:</Text>
            {examples.map((example) => (
              <ExampleCard
                key={example.id}
                sentence={example.sentence}
                highlightWord={example.highlightWord}
              />
            ))}
          </View>
        ) : (
          <View style={styles.noExamplesContainer}>
            <Text style={[styles.noExamplesText, { fontSize: scaledFontSize }]}>No examples available for this word.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#f8f8f8', // Light background for the whole screen
  },
  scrollViewContent: {
    flexGrow: 1,
    paddingBottom: 20, // Add some padding at the bottom
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#555',
  },
  errorText: {
    color: '#D32F2F', // Red for errors
    textAlign: 'center',
    marginBottom: 5,
  },
  meaningContainer: {
    marginVertical: 20,
    paddingHorizontal: 20,
  },
  meaningLabel: {
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  meaningText: {
    color: '#555',
    lineHeight: 26, // For better readability of the meaning
  },
  examplesContainer: {
    marginTop: 10,
    paddingBottom: 20,
  },
  examplesLabel: {
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 12,
  },
  noExamplesContainer: {
    marginTop: 20,
    alignItems: 'center',
  },
  noExamplesText: {
    color: '#777',
    fontStyle: 'italic',
  },
});

export default WordDetailScreen;
