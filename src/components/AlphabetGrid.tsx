
// src/components/AlphabetGrid.tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import theme from '../theme/theme'; // Assuming theme is accessible

interface AlphabetGridProps {
  onLetterSelect: (letter: string) => void;
}

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const AlphabetGrid: React.FC<AlphabetGridProps> = ({ onLetterSelect }) => {
  // Calculate grid columns based on screen width or a fixed number
  // For simplicity, let's aim for a responsive grid, or a fixed number of columns.
  // A 6-column grid would fit 26 letters nicely with some spacing.
  const columns = 6;
  const rows = Math.ceil(alphabet.length / columns);

  const renderGridItem = (letter: string, index: number) => {
    const rowIndex = Math.floor(index / columns);
    const colIndex = index % columns;

    return (
      <TouchableOpacity
        key={letter}
        style={[
          styles.gridItem,
          {
            // Basic flex layout for grid, could be more sophisticated with FlatGrid or similar
            // For now, a simple View structure with styles will suffice.
          },
        ]}
        onPress={() => onLetterSelect(letter)}
        accessible={true}
        accessibilityLabel={`Letter ${letter}`}
        accessibilityRole="button"
      >
        <View style={styles.gridItemContent}>
          <Text style={styles.letterText}>{letter}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  // To render a grid, we need to group items. A simple approach is to map and then slice.
  // A more robust approach for true grid layout might involve FlatList or a library,
  // but for this example, we'll use nested Views.

  const gridItems = alphabet.map(renderGridItem);

  // Group items into rows
  const rowsArray: React.ReactNode[][] = [];
  for (let i = 0; i < rows; i++) {
    const rowItems = gridItems.slice(i * columns, (i + 1) * columns);
    rowsArray.push(rowItems);
  }

  return (
    <View style={styles.container}>
      {rowsArray.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.md,
    backgroundColor: theme.colors.alphabetGrid, // Using a specific color for the grid background
    borderRadius: 12,
    marginVertical: theme.spacing.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-around', // Distribute items evenly
    marginBottom: theme.spacing.sm,
  },
  gridItem: {
    // Flex basis will determine how many columns fit.
    // With 6 columns, each item should take roughly 1/6th of the width, minus margins.
    // For simplicity, let's use flex: 1 on the row and distribute space.
    flex: 1, // Allow items to grow and shrink
    maxWidth: '15%', // Approximate width for 6 columns to fit with spacing
    aspectRatio: 1, // Make items square
    marginHorizontal: theme.spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridItemContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.white, // Background for each letter tile
    borderRadius: 8,
    elevation: 3, // Shadow for Android
    shadowColor: '#000', // Shadow for iOS
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  letterText: {
    ...theme.typography.alphabet,
    color: theme.colors.primary,
  },
});

export default AlphabetGrid;
