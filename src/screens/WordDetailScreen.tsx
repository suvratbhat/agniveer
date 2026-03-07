// src/screens/WordDetailScreen.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Dimensions } from 'react-native';
import * as Font from 'expo-font';
import { getWordById, Word } from '../db/wordRepository';
import { getTranslationForWord } from '../db/translationRepository';
import LanguageTab, { LanguageOption } from '../components/LanguageTab';
import PronunciationButton from '../components/PronunciationButton'; // Import the new component

// Get screen width for responsive styling
const { width } = Dimensions.get('window');

// --- Font Loading ---
// Define font names for Kannada and Hindi Noto Sans variants
// These paths should point to actual font files in the assets directory.
const NotoSansKannadaPath = require('../assets/fonts/NotoSansKannada-Regular.ttf');
const NotoSansHindiPath = require('../assets/fonts/NotoSansDevanagari-Regular.ttf');

const loadFontsAsync = async () => {
    try {
        await Font.loadAsync({
            'NotoSansKannada-Regular': NotoSansKannadaPath,
            'NotoSansDevanagari-Regular': NotoSansHindiPath,
        });
        console.log('Fonts loaded successfully!');
        return true;
    } catch (e) {
        console.error('Error loading fonts:', e);
        return false;
    }
};

interface TranslationDisplayProps {
    languageCode: string;
    translationText: string | null | undefined;
    englishMeaning: string | null | undefined;
}

const TranslationDisplay: React.FC<TranslationDisplayProps> = ({ languageCode, translationText, englishMeaning }) => {
    let displayStyle: any = styles.englishMeaning;
    let textToShow: string = englishMeaning || 'No translation available';

    if (languageCode === 'kn') {
        displayStyle = styles.kannadaMeaning;
        textToShow = translationText || englishMeaning || 'No translation available';
    } else if (languageCode === 'hi') {
        displayStyle = styles.hindiMeaning;
        textToShow = translationText || englishMeaning || 'No translation available';
    }

    return (
        <Text style={displayStyle}>
            {textToShow}
        </Text>
    );
};


interface WordDetailScreenProps {
    wordId: number;
}

const WordDetailScreen: React.FC<WordDetailScreenProps> = ({ wordId }) => {
    const [word, setWord] = useState<Word | null>(null);
    const [kannadaTranslation, setKannadaTranslation] = useState<string | null>(null);
    const [hindiTranslation, setHindiTranslation] = useState<string | null>(null);
    const [currentLanguage, setCurrentLanguage] = useState<string>('en'); // 'en', 'kn', 'hi'
    const [loading, setLoading] = useState<boolean>(true);
    const [fontsLoaded, setFontsLoaded] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const languageOptions: LanguageOption[] = [
        { code: 'en', label: 'EN' },
        { code: 'kn', label: 'ಕನ್ನಡ' },
        { code: 'hi', label: 'हिन्दी' },
    ];

    useEffect(() => {
        const initialize = async () => {
            setLoading(true);
            setError(null);

            // Load fonts
            const fontsAreLoaded = await loadFontsAsync();
            setFontsLoaded(fontsAreLoaded);

            try {
                // Fetch word details
                const wordData = await getWordById(wordId);
                if (wordData) {
                    setWord(wordData);

                    // Fetch translations in parallel
                    const [knTrans, hiTrans] = await Promise.all([
                        getTranslationForWord(wordId, 'kn'),
                        getTranslationForWord(wordId, 'hi'),
                    ]);

                    if (knTrans) setKannadaTranslation(knTrans.translation_text);
                    if (hiTrans) setHindiTranslation(hiTrans.translation_text);

                } else {
                    setError('Word not found.');
                }
            } catch (err) {
                console.error('Error fetching data:', err);
                setError('Failed to load word details and translations.');
            } finally {
                setLoading(false);
            }
        };

        initialize();
    }, [wordId]);

    const handleLanguageSelect = (langCode: string) => {
        setCurrentLanguage(langCode);
    };

    if (loading || !fontsLoaded) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color="#0000ff" />
                {!fontsLoaded && <Text>Loading fonts...</Text>}
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.centered}>
                <Text style={styles.errorText}>{error}</Text>
            </View>
        );
    }

    if (!word) {
        return (
            <View style={styles.centered}>
                <Text>No word data available.</Text>
            </View>
        );
    }

    const currentTranslationText = currentLanguage === 'kn' ? kannadaTranslation : (currentLanguage === 'hi' ? hindiTranslation : null);

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.englishWord}>{word.english_word}</Text>
                {/* Place PronunciationButton here, aligned to the right */}
                {word.audio_path && (
                    <View style={styles.pronunciationButtonContainer}>
                        <PronunciationButton audioPath={word.audio_path} size={45} />
                    </View>
                )}
            </View>

            <LanguageTab
                options={languageOptions}
                onSelect={handleLanguageSelect}
                initialLanguageCode={currentLanguage}
            />

            <View style={styles.content}>
                <Text style={styles.meaningLabel}>Meaning:</Text>
                <TranslationDisplay
                    languageCode={currentLanguage}
                    translationText={currentLanguage === 'kn' ? kannadaTranslation : (currentLanguage === 'hi' ? hindiTranslation : undefined)}
                    englishMeaning={word.english_meaning}
                />
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: '#fff',
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    header: {
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        paddingBottom: 15,
        marginBottom: 20,
        alignItems: 'center', // Center the word itself
        flexDirection: 'row', // Use flex row for alignment
        justifyContent: 'space-between', // Space out word and button
        width: '100%',
    },
    englishWord: {
        fontSize: width < 380 ? 28 : 32, // Responsive font size
        fontWeight: 'bold',
        textAlign: 'left', // Align word to the left
        color: '#333',
        flex: 1, // Allow word to take available space
    },
    pronunciationButtonContainer: {
        marginLeft: 10, // Add some space between the word and the button
    },
    content: {
        marginTop: 10,
    },
    meaningLabel: {
        fontSize: 18,
        fontWeight: '600',
        color: '#555',
        marginBottom: 8,
    },
    englishMeaning: {
        fontSize: 20,
        color: '#444',
        lineHeight: 30,
    },
    kannadaMeaning: {
        fontSize: 22, // Slightly larger for script readability
        color: '#000', // Black for Kannada text
        fontFamily: 'NotoSansKannada-Regular', // Apply Kannada font
        lineHeight: 32, // Adjust line height for script
    },
    hindiMeaning: {
        fontSize: 22, // Slightly larger for script readability
        color: '#000', // Black for Hindi text
        fontFamily: 'NotoSansDevanagari-Regular', // Apply Hindi font
        lineHeight: 32, // Adjust line height for script
    },
    errorText: {
        fontSize: 18,
        color: 'red',
        textAlign: 'center',
    },
});

export default WordDetailScreen;
