// __tests__/WordDetailScreen.test.ts
import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import WordDetailScreen from '../src/screens/WordDetailScreen';
import { getWordById, Word } from '../src/db/wordRepository';
import { getTranslationForWord } from '../src/db/translationRepository';
import * as Font from 'expo-font';
import { Dimensions } from 'react-native';

// Mocking dependencies
jest.mock('../src/db/wordRepository');
jest.mock('../src/db/translationRepository');
jest.mock('expo-font', () => ({
    loadAsync: jest.fn(),
}));

// Mock Dimensions to control screen width for responsive tests
const mockDim = { width: 400, height: 800, scale: 1, fontScale: 1 };
Dimensions.get = jest.fn(() => mockDim);

const mockWordRepository = getWordById as jest.Mock;
const mockTranslationRepository = getTranslationForWord as jest.Mock;
const mockFontLoader = Font.loadAsync as jest.Mock;

describe('WordDetailScreen', () => {
    const testWordId = 1;
    const mockWord: Word = {
        id: testWordId,
        english_word: 'Hello',
        english_meaning: 'A greeting used when meeting someone or when starting a letter or telephone call.',
    };

    beforeEach(() => {
        jest.clearAllMocks();

        // Default mock behavior for fonts to be loaded
        mockFontLoader.mockResolvedValue(true);

        // Default mock behavior for word repository
        mockWordRepository.mockResolvedValue(mockWord);

        // Default mock behavior for translation repository
        mockTranslationRepository.mockResolvedValue(null); // Assume no translations by default
    });

    it('renders loading indicator while fetching data', async () => {
        // Keep fetch pending to see loading state
        mockWordRepository.mockImplementation(async () => {
            await new Promise(resolve => setTimeout(resolve, 100)); // Simulate delay
            return mockWord;
        });

        const { getByTestId, queryByText } = render(<WordDetailScreen wordId={testWordId} />);

        // Loading indicator should be visible
        expect(getByTestId('ActivityIndicator')).toBeTruthy();
        // Word details should not be visible yet
        expect(queryByText('Hello')).toBeNull();
    });

    it('renders error message if word is not found', async () => {
        mockWordRepository.mockResolvedValue(null); // Simulate word not found

        const { findByText } = render(<WordDetailScreen wordId={testWordId} />);

        const errorText = await findByText('Word not found.');
        expect(errorText).toBeTruthy();
    });

    it('renders error message if fetching word details fails', async () => {
        const errorMessage = 'Database error';
        mockWordRepository.mockRejectedValue(new Error(errorMessage));

        const { findByText } = render(<WordDetailScreen wordId={testWordId} />);

        const errorText = await findByText('Failed to load word details and translations.');
        expect(errorText).toBeTruthy();
    });

    it('renders error message if fetching translations fails', async () => {
        mockWordRepository.mockResolvedValue(mockWord);
        mockTranslationRepository.mockRejectedValue(new Error('Translation DB error'));

        const { findByText } = render(<WordDetailScreen wordId={testWordId} />);

        const errorText = await findByText('Failed to load word details and translations.');
        expect(errorText).toBeTruthy();
    });

    it('displays English word and meaning when no translations are available', async () => {
        const { findByText } = render(<WordDetailScreen wordId={testWordId} />);

        const englishWord = await findByText('Hello');
        const englishMeaning = await findByText('A greeting used when meeting someone or when starting a letter or telephone call.');

        expect(englishWord).toBeTruthy();
        expect(englishMeaning).toBeTruthy();
    });

    it('displays Kannada translation when Kannada tab is selected', async () => {
        const mockKannadaTranslation = 'ನಮಸ್ಕಾರ';
        mockTranslationRepository.mockImplementation((wordId, langCode) => {
            if (langCode === 'kn') return Promise.resolve({ id: 1, word_id: wordId, language_code: 'kn', translation_text: mockKannadaTranslation });
            if (langCode === 'hi') return Promise.resolve(null); // No Hindi translation
            return Promise.resolve(null);
        });

        const { findByText, getByText } = render(<WordDetailScreen wordId={testWordId} />);

        // Wait for initial load (English)
        await findByText('Hello');

        // Find and press the Kannada tab
        const kannadaTab = getByText('ಕನ್ನಡ');
        fireEvent.press(kannadaTab);

        // Wait for the translation to update
        const kannadaMeaning = await findByText(mockKannadaTranslation);
        expect(kannadaMeaning).toBeTruthy();
    });

    it('displays Hindi translation when Hindi tab is selected', async () => {
        const mockHindiTranslation = 'नमस्ते';
        mockTranslationRepository.mockImplementation((wordId, langCode) => {
            if (langCode === 'kn') return Promise.resolve(null); // No Kannada translation
            if (langCode === 'hi') return Promise.resolve({ id: 1, word_id: wordId, language_code: 'hi', translation_text: mockHindiTranslation });
            return Promise.resolve(null);
        });

        const { findByText, getByText } = render(<WordDetailScreen wordId={testWordId} />);

        // Wait for initial load (English)
        await findByText('Hello');

        // Find and press the Hindi tab
        const hindiTab = getByText('हिन्दी');
        fireEvent.press(hindiTab);

        // Wait for the translation to update
        const hindiMeaning = await findByText(mockHindiTranslation);
        expect(hindiMeaning).toBeTruthy();
    });

    it('displays English meaning if translation is not found for selected language', async () => {
        // Kannada translation exists, but Hindi does not. Test switching to Hindi.
        const mockKannadaTranslation = 'ನಮಸ್ಕಾರ';
        mockTranslationRepository.mockImplementation((wordId, langCode) => {
            if (langCode === 'kn') return Promise.resolve({ id: 1, word_id: wordId, language_code: 'kn', translation_text: mockKannadaTranslation });
            if (langCode === 'hi') return Promise.resolve(null); // No Hindi translation
            return Promise.resolve(null);
        });

        const { findByText, getByText } = render(<WordDetailScreen wordId={testWordId} />);

        // Wait for initial load (English)
        await findByText('Hello');

        // Switch to Hindi tab
        const hindiTab = getByText('हिन्दी');
        fireEvent.press(hindiTab);

        // Should fall back to English meaning
        const englishMeaning = await findByText('A greeting used when meeting someone or when starting a letter or telephone call.');
        expect(englishMeaning).toBeTruthy();
    });

    it('falls back to "No translation available" if both translations are missing', async () => {
        // Ensure both translations are null
        mockTranslationRepository.mockResolvedValue(null);

        const { findByText, getByText } = render(<WordDetailScreen wordId={testWordId} />);

        // Wait for initial load (English)
        await findByText('Hello');

        // Switch to Kannada tab
        const kannadaTab = getByText('ಕನ್ನಡ');
        fireEvent.press(kannadaTab);
        await findByText('No translation available'); // Should show fallback

        // Switch to Hindi tab
        const hindiTab = getByText('हिन्दी');
        fireEvent.press(hindiTab);
        await findByText('No translation available'); // Should still show fallback
    });

    it('loads fonts and displays them correctly', async () => {
        // Assume fonts are loaded and Kannada/Hindi translations are available
        const mockKannadaTranslation = 'ನಮಸ್ಕಾರ';
        mockTranslationRepository.mockImplementation((wordId, langCode) => {
            if (langCode === 'kn') return Promise.resolve({ id: 1, word_id: wordId, language_code: 'kn', translation_text: mockKannadaTranslation });
            return Promise.resolve(null);
        });

        const { findByText, getByText } = render(<WordDetailScreen wordId={testWordId} />);

        // Wait for font loading and data fetch to complete
        await waitFor(() => expect(mockFontLoader).toHaveBeenCalled());
        await findByText('Hello');

        const kannadaTab = getByText('ಕನ್ನಡ');
        fireEvent.press(kannadaTab);

        const kannadaMeaning = await findByText(mockKannadaTranslation);
        expect(kannadaMeaning).toBeTruthy();

        // Note: We cannot directly assert font family applied without deeper mocking or inspecting styles,
        // but the text should be rendered correctly and the correct translation should appear.
    });
});
