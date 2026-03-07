// src/screens/FavoritesScreen.tsx

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  PixelRatio,
} from 'react-native';
import { useFavorites, FavoriteWord } from '../hooks/useFavorites';
import ExampleCard from '../components/ExampleCard'; // Reusing ExampleCard for display
import { Word } from '../db/wordRepository'; // To satisfy type for removeFavorite and ExampleCard

// Custom component for rendering favorite items within the FlatList
const FavoriteItem: React.FC<{ item: FavoriteWord; onRemove: (wordId: number) => void }> = ({ item, onRemove }) => {
  const { english_word, english_meaning, added_at } = item;
  // Map FavoriteWord to Word type for compatibility with functions expecting it.
  // The 'id' from FavoriteWord correctly maps to the word's ID.
  const wordDetailsForCard: Word = {
    id: item.id,
    english_word: english_word,
    english_meaning: english_meaning,
    audio_path: item.audio_path, // Include audio_path if available from FavoriteWord
  };

  const formattedDate = new Date(added_at).toLocaleDateString();

  const handleRemovePress = () => {
    Alert.alert(
      'Remove Favorite',
      `Are you sure you want to remove "${english_word}" from your favorites?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', onPress: () => onRemove(item.id), style: 'destructive' }, // item.id is the word ID
      ],
      { cancelable: true }
    );
  };

  // For ExampleCard, we display the meaning and highlight the word itself.
  // If meaning is null, construct a placeholder sentence.
  const displaySentence = english_meaning || `"${english_word}" has no detailed meaning.`;

  // Scaling font sizes based on PixelRatio for better accessibility
  const fontScale = PixelRatio.getFontScale();
  const baseFontSize = 15; // Base font size for date/remove button text
  const scaledFontSize = baseFontSize / fontScale;
  const finalFontSize = Math.max(scaledFontSize, 12); // Ensure minimum font size

  const baseDateFontSize = 13;
  const scaledDateFontSize = baseDateFontSize / fontScale;
  const finalDateFontSize = Math.max(scaledDateFontSize, 10);


  return (
    <View style={styles.itemContainer}>
      {/* Using ExampleCard to display the word and its meaning */}
      <ExampleCard sentence={displaySentence} highlightWord={english_word} />
      <View style={styles.itemFooter}>
        <Text style={[styles.addedDateText, { fontSize: finalDateFontSize }]}>Added: {formattedDate}</Text>
        <TouchableOpacity onPress={handleRemovePress} style={styles.removeButton}>
          <Text style={[styles.removeButtonText, { fontSize: finalFontSize }]}>Remove</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};


const FavoritesScreen: React.FC = () => {
  const { favoriteWords, isLoading, removeFavorite } = useFavorites();

  // Scaling font sizes based on PixelRatio
  const fontScale = PixelRatio.getFontScale();
  const baseEmptyTextSize = 20;
  const scaledEmptyTextSize = baseEmptyTextSize / fontScale;
  const finalEmptyTextSize = Math.max(scaledEmptyTextSize, 16);

  const baseEmptySubTextSize = 16;
  const scaledEmptySubTextSize = baseEmptyTextSize / fontScale;
  const finalEmptySubTextSize = Math.max(scaledEmptySubTextSize, 12);


  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading favorites...</Text>
      </View>
    );
  }

  if (!favoriteWords || favoriteWords.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={[styles.emptyText, { fontSize: finalEmptyTextSize }]}>No favorite words yet.</Text>
        <Text style={[styles.emptySubText, { fontSize: finalEmptySubTextSize }]}>Tap the star icon on word details to add words to your collection.</Text>
      </View>
    );
  }

  const renderItem = useCallback(({ item }: { item: FavoriteWord }) => (
    <FavoriteItem item={item} onRemove={removeFavorite} />
  ), [removeFavorite]); // removeFavorite is stable due to useCallback in hook

  return (
    <View style={styles.container}>
      <FlatList
        data={favoriteWords}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()} // Use word ID as key
        contentContainerStyle={styles.listContentContainer}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f8f8', // Slightly off-white background for the screen
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 18 / PixelRatio.getFontScale(),
    color: '#007AFF',
  },
  emptyText: {
    color: '#555',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubText: {
    color: '#777',
    textAlign: 'center',
  },
  listContentContainer: {
    paddingVertical: 10, // Add padding at the top and bottom of the list
  },
  itemContainer: {
    marginBottom: 15, // Space between favorite items
  },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginHorizontal: 20, // Align with ExampleCard horizontal margins
    paddingHorizontal: 5, // Slight padding for footer elements
  },
  addedDateText: {
    color: '#888',
  },
  removeButton: {
    backgroundColor: '#ff6b6b', // Red color for remove button
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 5,
  },
  removeButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});

export default FavoritesScreen;
