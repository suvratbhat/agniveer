
// src/theme/theme.ts

// A vibrant and playful theme designed for young users.
// Incorporates bright colors, playful typography, and ample spacing for easy interaction.

export const colors = {
  primary: '#FF6B6B', // Bright red for emphasis
  secondary: '#4ECDC4', // Teal for accents
  accent: '#45B7D1', // Sky blue for contrast
  background: '#FDFEFE', // Off-white for clean background
  text: '#333333', // Dark gray for readability
  textMuted: '#777777',
  white: '#FFFFFF',
  star: '#FFD700', // Gold for favorites
  alphabetGrid: '#FFEAA7', // Light yellow for alphabet grid background
};

export const typography = {
  h1: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  h2: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  body: {
    fontSize: 18,
    fontWeight: 'normal',
  },
  button: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  alphabet: {
    fontSize: 28,
    fontWeight: 'bold',
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const theme = {
  colors,
  typography,
  spacing,
  // Placeholder for mascot asset
  mascotImage: require('../assets/mascot.png'), // Assuming a mascot.png exists in assets
  // Placeholder for icons, assuming react-native-vector-icons or similar
  icons: {
    search: 'search-outline', // Example icon name
    learn: 'book-outline',
    favorites: 'heart-outline',
    home: 'home-outline',
  },
};

export type Theme = typeof theme;
export type Colors = typeof colors;
export type Spacing = typeof spacing;
export type Typography = typeof typography;

export default theme;
