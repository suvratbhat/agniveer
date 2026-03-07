
// src/navigation/AppNavigator.tsx
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons'; // Assuming usage of expo vector icons

import HomeScreen from '../screens/HomeScreen';
import LearnScreen from '../screens/LearnScreen';
import FavoritesScreen from '../screens/FavoritesScreen';
import SpellingQuizScreen from '../screens/SpellingQuizScreen'; // Import the newly created screen
import ParentalSettingsScreen from '../screens/ParentalSettingsScreen'; // Import the new Parental Settings screen

import theme from '../theme/theme';

// Define the types for your navigation parameters
export type RootStackParamList = {
  Home: undefined;
  Learn: undefined;
  Favorites: undefined;
  Practice: undefined;
  Settings: undefined; // Add Settings to theParamList
};

const Tab = createBottomTabNavigator<RootStackParamList>();

const AppNavigator: React.FC = () => {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName: React.ComponentProps<typeof Ionicons>['name'];
            let iconSize = size;
            let iconColor = color;

            // Apply theme colors and larger size for focus state
            if (focused) {
              iconColor = theme.colors.primary;
              iconSize = size + 8; // Make focused icon slightly larger
            }

            if (route.name === 'Home') {
              iconName = focused ? 'home' : 'home-outline';
            } else if (route.name === 'Learn') {
              iconName = focused ? 'book' : 'book-outline';
            } else if (route.name === 'Favorites') {
              iconName = focused ? 'heart' : 'heart-outline';
            } else if (route.name === 'Practice') {
              iconName = focused ? 'pencil-outline' : 'pencil'; // Using pencil icon for spelling practice
            } else if (route.name === 'Settings') { // Icon for the new Settings tab
              iconName = focused ? 'cog' : 'cog-outline'; // Gear icon for settings
            } else {
              iconName = 'help-circle-outline'; // Fallback
            }

            return <Ionicons name={iconName} size={iconSize} color={iconColor} />;
          },
          tabBarActiveTintColor: theme.colors.primary,
          tabBarInactiveTintColor: theme.colors.textMuted,
          tabBarStyle: {
            backgroundColor: theme.colors.white,
            paddingVertical: theme.spacing.sm,
            height: 70, // Increased height for larger touch targets
            borderTopWidth: 0, // Clean look
          },
          tabLabelStyle: {
            fontSize: theme.typography.button.fontSize - 4, // Slightly smaller than button text
            fontWeight: 'bold',
            marginTop: theme.spacing.xs,
          },
          headerShown: false, // Hide default headers, screens will manage their own if needed
        })}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{ title: 'Home' }}
        />
        <Tab.Screen
          name="Learn"
          component={LearnScreen}
          options={{ title: 'Learn' }}
        />
        <Tab.Screen
          name="Favorites"
          component={FavoritesScreen}
          options={{ title: 'Favorites' }}
        />
        <Tab.Screen
          name="Practice"
          component={SpellingQuizScreen}
          options={{ title: 'Practice' }}
        />
        {/* Add the new Settings tab */}
        <Tab.Screen
          name="Settings"
          component={ParentalSettingsScreen}
          options={{ title: 'Settings' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
