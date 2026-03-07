// src/screens/ParentalSettingsScreen.tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import PinGate from '../components/PinGate';
import { useAgeGroup, AgeGroup, AGE_GROUPS } from '../hooks/useAgeGroup';
import theme from '../theme/theme'; // Assuming theme is available and configured

const ParentalSettingsScreen: React.FC = () => {
    const { ageGroup, difficultyLevel, setAgeGroup, isLoading } = useAgeGroup();

    // If the hook is still loading, display a loading indicator.
    if (isLoading) {
        return (
            <View style={[styles.container, styles.centered]}>
                <Text>Loading settings...</Text>
            </View>
        );
    }

    const handleAgeGroupSelect = (newAgeGroup: AgeGroup) => {
        setAgeGroup(newAgeGroup);
    };

    return (
        <PinGate>
            <ScrollView contentContainerStyle={styles.container}>
                <Text style={styles.title}>Parental Settings</Text>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Child's Age Group</Text>
                    <Text style={styles.currentSetting}>
                        Current: {AGE_GROUPS[ageGroup].label} (Difficulty Level: {difficultyLevel})
                    </Text>

                    <View style={styles.optionsContainer}>
                        {Object.entries(AGE_GROUPS).map(([key, config]) => (
                            <TouchableOpacity
                                key={key}
                                style={[
                                    styles.optionButton,
                                    ageGroup === key ? styles.optionButtonSelected : styles.optionButtonDefault,
                                ]}
                                onPress={() => handleAgeGroupSelect(key as AgeGroup)}
                            >
                                <Text style={[
                                    styles.optionButtonText,
                                    ageGroup === key ? styles.optionButtonTextSelected : styles.optionButtonTextDefault,
                                ]}>
                                    {config.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Additional settings could go here, protected by the PinGate */}
                {/* e.g., Reset PIN button, etc. */}

            </ScrollView>
        </PinGate>
    );
};

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        padding: theme.spacing.md,
        backgroundColor: theme.colors.background,
    },
    centered: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        textAlign: 'center',
        color: theme.colors.primary,
        marginBottom: theme.spacing.xl,
    },
    section: {
        width: '100%',
        marginBottom: theme.spacing.lg,
        padding: theme.spacing.md,
        backgroundColor: theme.colors.white,
        borderRadius: theme.shape.borderRadius,
        elevation: 3, // Shadow for Android
        shadowColor: '#000', // Shadow for iOS
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: theme.colors.text,
        marginBottom: theme.spacing.sm,
    },
    currentSetting: {
        fontSize: 16,
        color: theme.colors.textMuted,
        marginBottom: theme.spacing.md,
        fontStyle: 'italic',
    },
    optionsContainer: {
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
    },
    optionButton: {
        paddingVertical: theme.spacing.md,
        paddingHorizontal: theme.spacing.lg,
        borderRadius: theme.shape.borderRadius,
        borderWidth: 1,
        marginBottom: theme.spacing.sm,
        width: '100%',
        alignItems: 'center',
    },
    optionButtonDefault: {
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.white,
    },
    optionButtonSelected: {
        borderColor: theme.colors.primary,
        backgroundColor: theme.colors.primary,
    },
    optionButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    optionButtonTextDefault: {
        color: theme.colors.text,
    },
    optionButtonTextSelected: {
        color: theme.colors.white,
    },
});

export default ParentalSettingsScreen;
