// src/components/WordHeader.tsx

import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, PixelRatio, TouchableOpacity } from 'react-native';
import { useFavorites } from '../hooks/useFavorites'; // Import the hook
import { Word } from '../db/wordRepository'; // Import the Word type

interface WordHeaderProps {
  word: Word; // Changed to accept the full Word object
  // Potentially add an onFavoriteChange callback if needed by parent
}

const WordHeader: React.FC<WordHeaderProps> = ({ word }) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const [isFavorited, setIsFavorited] = useState<boolean>(false);
  const [loadingFavoriteStatus, setLoadingFavoriteStatus] = useState<boolean>(true);

  // Fetch initial favorite status for this word when the component mounts or word changes
  useEffect(() => {
    const checkStatus = async () => {
      setLoadingFavoriteStatus(true);
      try {
        const status = await isFavorite(word.id);
        setIsFavorited(status);
      } catch (error) {
        console.error(`Error fetching favorite status for word ID ${word.id}:`, error);
        // Handle error, maybe set a default or an error state for the icon
      } finally {
        setLoadingFavoriteStatus(false);
      }
    };
    checkStatus();
  }, [word.id, isFavorite]); // Re-check if word ID changes or isFavorite hook reference changes

  const handleToggle = useCallback(async () => {
    if (loadingFavoriteStatus) return; // Prevent toggling while status is being loaded

    // Optimistic UI update: toggle the local state immediately
    setIsFavorited(prev => !prev);
    try {
      await toggleFavorite(word);
      // The hook's internal state management will handle updates to the global favorites list.
      // The local 'isFavorited' state is for immediate UI feedback.
    } catch (error) {
      console.error(`Failed to toggle favorite for word ID ${word.id}:`, error);
      // Revert optimistic UI update if toggle failed
      setIsFavorited(prev => !prev);
    }
  }, [word, toggleFavorite, loadingFavoriteStatus]); // Include loadingFavoriteStatus to prevent toggling during load

  const fontScale = PixelRatio.getFontScale();
  const baseFontSize = 36;
  // Adjust font size based on scaling factor to maintain readability
  const scaledFontSize = baseFontSize / fontScale;
  // Ensure minimum font size if scaling is extreme
  const finalFontSize = Math.max(scaledFontSize, 24); // Example minimum size

  const meaningScale = PixelRatio.getFontScale();
  const baseMeaningFontSize = 16;
  const scaledMeaningFontSize = baseMeaningFontSize / meaningScale;
  const finalMeaningFontSize = Math.max(scaledMeaningFontSize, 12);

  const starScale = PixelRatio.getFontScale();
  const baseStarSize = 30;
  const scaledStarSize = baseStarSize / starScale;
  const finalStarSize = Math.max(scaledStarSize, 20);


  return (
    <View style={styles.container}>
      <View style={styles.wordAndIconContainer}>
        <Text style={[styles.wordText, { fontSize: finalFontSize }]}>
          {word.english_word}
        </Text>
        <TouchableOpacity onPress={handleToggle} disabled={loadingFavoriteStatus} style={styles.favoriteButton}>
          {/* Using a text-based star emoji for simplicity. Ideally use an icon library like 'react-native-vector-icons'. */}
          <Text style={[
            styles.starIcon,
            { fontSize: finalStarSize },
            isFavorited ? styles.starIconFilled : styles.starIconOutline
          ]}>
            {isFavorited ? '★' : '☆'}
          </Text>
        </TouchableOpacity>
      </View>
      {/* Optionally display meaning if available */}
      {word.english_meaning && (
        <Text style={[styles.meaningText, { fontSize: finalMeaningFontSize }]}>{word.english_meaning}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f0f0',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  wordAndIconContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    flexWrap: 'wrap', // Allow items to wrap to new line if container is too narrow
  },
  wordText: {
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginRight: 10, // Space between word and icon
    // flexShrink: 1, // Removed flexShrink as flexWrap handles overflow better for this layout
  },
  meaningText: {
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
    width: '100%', // Ensure meaning text also takes full width if needed
  },
  favoriteButton: {
    padding: 8, // Make the touchable area larger for easier interaction
    marginLeft: 10, // Add margin to separate from the word text more clearly if not wrapping
  },
  starIcon: {
    // fontSize is handled inline for dynamic scaling
  },
  starIconOutline: {
    color: '#ccc', // Color for outline star
  },
  starIconFilled: {
    color: '#FFD700', // Gold color for filled star
  },
});

export default WordHeader;
