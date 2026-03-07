
// src/screens/LearnScreen.tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import theme from '../theme/theme'; // Assuming theme is accessible

const LearnScreen: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Learn New Things!</Text>
      <Text style={styles.text}>This is where kids can explore and learn.</Text>
      {/* Placeholder for learning content */}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    padding: theme.spacing.md,
  },
  title: {
    ...theme.typography.h1,
    color: theme.colors.primary,
    marginBottom: theme.spacing.lg,
  },
  text: {
    ...theme.typography.body,
    color: theme.colors.text,
    textAlign: 'center',
  },
});

export default LearnScreen;
