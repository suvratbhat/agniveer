
// src/screens/HomeScreen.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Image,
  TouchableOpacity,
  Animated,
  Keyboard,
  Platform,
} from 'react-native';
import theme from '../theme/theme';
import AlphabetGrid from '../components/AlphabetGrid';

// Assuming you have a mascot.png in src/assets/
// And potentially an icon library like react-native-vector-icons or Expo's Ionicons for search icon.
// For simplicity, we'll use a placeholder image source.
// If using Expo, ensure you have installed @expo/vector-icons and react-native-safe-area-context

interface HomeScreenProps {
  // Navigation prop not directly used here as we handle letter selection internally
  // but it might be passed down if we were navigating to filtered lists.
  // For now, we'll simulate navigation or filtering.
  navigation: any; // Placeholder type, replace with actual navigation type if needed
}

const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [showCursor, setShowCursor] = useState(true);
  const cursorBlinkAnimation = useRef(new Animated.Value(0)).current;

  const mascotImage = theme.mascotImage; // Path to mascot image
  const searchIcon = theme.icons.search; // Icon name for search

  // Animation for blinking cursor
  useEffect(() => {
    if (isSearchFocused) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(cursorBlinkAnimation, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(cursorBlinkAnimation, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      cursorBlinkAnimation.stopAnimation();
      Animated.timing(cursorBlinkAnimation, {
        toValue: 0, // Ensure cursor is off when not focused
        duration: 100,
        useNativeDriver: true,
      }).start();
    }
    // Cleanup animation on unmount
    return () => cursorBlinkAnimation.stopAnimation();
  }, [isSearchFocused, cursorBlinkAnimation]);

  const cursorOpacity = cursorBlinkAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1], // 0 = invisible, 1 = visible
  });

  const handleSearchFocus = () => {
    setIsSearchFocused(true);
    // Simulate blinking cursor by controlling visibility
    setShowCursor(true);
    Animated.loop(
      Animated.sequence([
        Animated.timing(cursorBlinkAnimation, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(cursorBlinkAnimation, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const handleSearchBlur = () => {
    setIsSearchFocused(false);
    cursorBlinkAnimation.stopAnimation();
    setShowCursor(true); // Keep cursor visible until animation stops fully
    Animated.timing(cursorBlinkAnimation, {
      toValue: 0, // Ensure cursor is off when not focused
      duration: 100,
      useNativeDriver: true,
    }).start();
    // If search query is empty, maybe show mascot again or reset state
    if (searchQuery === '') {
      // Logic to reset or show mascot prominently
    }
  };

  const handleLetterSelect = (letter: string) => {
    console.log(`Letter selected: ${letter}`);
    // In a real app, this would trigger navigation to a filtered word list
    // For now, we can set the search query and potentially trigger a navigation
    setSearchQuery(letter);
    setIsSearchFocused(true); // Keep focus on search for consistency
    // Example: navigation.navigate('WordList', { filter: letter });
    // For this exercise, we'll just update search query and maybe log
    alert(`Navigating to words starting with "${letter}"`); // Simple feedback
  };

  const renderSearchInput = () => (
    <View style={styles.searchInputContainer}>
      <TouchableOpacity onPress={handleSearchFocus} style={styles.inputTouchable}>
        <View style={styles.innerInputContainer}>
          {/* Placeholder for Search Icon */}
          <Animated.View style={[styles.iconContainer, { opacity: isSearchFocused ? 1 : 0.7 }]}>
            {/* If using react-native-vector-icons or similar */}
            {/* <Icon name={searchIcon} size={30} color={theme.colors.textMuted} /> */}
            <Text style={styles.iconPlaceholder}>🔍</Text>
          </Animated.View>
          <TextInput
            style={styles.input}
            placeholder="Search for words..."
            placeholderTextColor={theme.colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={handleSearchFocus}
            onBlur={handleSearchBlur}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => {
              console.log('Search submitted:', searchQuery);
              // Handle actual search submission
              Keyboard.dismiss();
            }}
          />
          {isSearchFocused && (
            <Animated.View style={[styles.cursor, { opacity: cursorOpacity }]}>
              <Text style={styles.cursorText}>|</Text>
            </Animated.View>
          )}
        </View>
      </TouchableOpacity>
    </View>
  );

  const renderMascot = () => (
    <View style={styles.mascotContainer}>
      <Image
        source={mascotImage} // Use the path from theme
        style={styles.mascotImage}
        resizeMode="contain"
      />
    </View>
  );

  const renderContent = () => {
    if (searchQuery) {
      // If there's a search query, display search results or relevant content.
      // For now, we can show a message or an empty state.
      return (
        <View style={styles.resultsContainer}>
          <Text style={styles.resultsText}>Showing results for "{searchQuery}"...</Text>
          {/* Placeholder for actual search results */}
        </View>
      );
    } else {
      // Default view: mascot and alphabet grid
      return (
        <>
          {renderMascot()}
          <AlphabetGrid onLetterSelect={handleLetterSelect} />
        </>
      );
    }
  };

  return (
    <View style={styles.container}>
      {renderSearchInput()}
      <View style={styles.contentArea}>
        {renderContent()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    // Padding top to account for status bar, adjust as needed or use SafeAreaView
    paddingTop: Platform.OS === 'ios' ? theme.spacing.xxl : theme.spacing.lg,
  },
  searchInputContainer: {
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  inputTouchable: {
    // Ensure the touchable area is large
    paddingVertical: theme.spacing.sm,
    borderRadius: 12,
    backgroundColor: theme.colors.white,
    elevation: 5, // Shadow for Android
    shadowColor: '#000', // Shadow for iOS
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  innerInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  iconContainer: {
    marginRight: theme.spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
    width: 30, // Fixed width for icon area
  },
  iconPlaceholder: {
    fontSize: 28,
  },
  input: {
    flex: 1,
    fontSize: theme.typography.body.fontSize + 2, // Slightly larger font for input
    fontWeight: 'bold',
    color: theme.colors.text,
    padding: 0, // Remove default padding
    margin: 0, // Remove default margin
  },
  cursor: {
    marginLeft: theme.spacing.xs,
  },
  cursorText: {
    fontSize: theme.typography.body.fontSize + 8, // Larger cursor
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
  contentArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
  },
  mascotContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '80%',
    maxWidth: 300,
  },
  mascotImage: {
    width: '100%',
    height: '100%',
  },
  resultsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  resultsText: {
    ...theme.typography.h2,
    color: theme.colors.textMuted,
  },
});

export default HomeScreen;
