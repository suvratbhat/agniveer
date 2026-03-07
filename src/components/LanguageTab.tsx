// src/components/LanguageTab.tsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

// Define the structure for a language option
export interface LanguageOption {
    code: string; // e.g., 'en', 'kn', 'hi'
    label: string; // e.g., 'EN', 'ಕನ್ನಡ', 'हिन्दी'
    icon?: React.ReactNode; // Optional icon for the tab
}

// Define the props for the LanguageTab component
interface LanguageTabProps {
    options: LanguageOption[];
    onSelect: (languageCode: string) => void;
    initialLanguageCode?: string;
}

const LanguageTab: React.FC<LanguageTabProps> = ({
    options,
    onSelect,
    initialLanguageCode = options.length > 0 ? options[0].code : '',
}) => {
    const [activeLanguage, setActiveLanguage] = useState<string>(initialLanguageCode);

    const handlePress = (languageCode: string) => {
        setActiveLanguage(languageCode);
        onSelect(languageCode);
    };

    return (
        <View style={styles.container}>
            {options.map((option) => (
                <TouchableOpacity
                    key={option.code}
                    style={[
                        styles.tabButton,
                        activeLanguage === option.code ? styles.activeTab : styles.inactiveTab,
                    ]}
                    onPress={() => handlePress(option.code)}
                >
                    {option.icon ? (
                        option.icon
                    ) : (
                        <Text
                            style={[
                                styles.tabText,
                                activeLanguage === option.code ? styles.activeTabText : styles.inactiveTabText,
                            ]}
                        >
                            {option.label}
                        </Text>
                    )}
                </TouchableOpacity>
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f0f0f0', // Light gray background for the tab bar container
        borderRadius: 8,
        marginVertical: 10,
        padding: 5,
    },
    tabButton: {
        flex: 1, // Distribute space equally among tabs
        paddingVertical: 12,
        paddingHorizontal: 15,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 6,
        marginHorizontal: 3,
    },
    activeTab: {
        backgroundColor: '#007AFF', // Blue for active tab
    },
    inactiveTab: {
        backgroundColor: 'transparent', // Transparent for inactive tabs
    },
    tabText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#ffffff', // White text for active tab
    },
    activeTabText: {
        color: '#ffffff', // White text for active tab
    },
    inactiveTabText: {
        color: '#333333', // Dark gray text for inactive tabs
    },
});

export default LanguageTab;
