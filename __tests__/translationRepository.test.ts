// __tests__/translationRepository.test.ts
import 'react-native';
import * as SQLite from 'expo-sqlite';
import {
    addTranslation,
    getTranslationsByWordId,
    getTranslationForWord,
    Translation,
} from '../src/db/translationRepository';
import { getDatabase } from '../src/db/database'; // Assuming this is how you get the DB instance

// Mock expo-sqlite
jest.mock('expo-sqlite', () => {
    const mockDB = {
        execAsync: jest.fn(),
        getFirstAsync: jest.fn(),
        getAsync: jest.fn(),
        closeAsync: jest.fn(),
    };
    return {
        openDatabase: jest.fn(() => mockDB),
    };
});

// Mock getDatabase to return our mockDB
jest.mock('../src/db/database', () => ({
    getDatabase: jest.fn(() => Promise.resolve(jest.requireMock('expo-sqlite').openDatabase('mock.db'))),
}));

describe('Translation Repository', () => {
    const mockDB = SQLite.openDatabase('mock.db') as any; // Cast to 'any' to access mock methods

    beforeEach(() => {
        jest.clearAllMocks();
        // Resetting mockDB methods for each test
        mockDB.execAsync.mockReset();
        mockDB.getFirstAsync.mockReset();
        mockDB.getAsync.mockReset();
    });

    describe('addTranslation', () => {
        it('should add a translation successfully', async () => {
            const wordId = 1;
            const languageCode = 'kn';
            const translationText = 'ಕನ್ನಡ';

            mockDB.execAsync.mockResolvedValue([{}]); // Simulate successful execution

            await addTranslation(wordId, languageCode, translationText);

            expect(mockDB.execAsync).toHaveBeenCalledWith(
                'INSERT INTO translations (word_id, language_code, translation_text) VALUES (?, ?, ?)',
                [wordId, languageCode, translationText]
            );
        });

        it('should throw an error if database is not available', async () => {
            // Mock getDatabase to return null
            jest.mock('../src/db/database', () => ({
                getDatabase: jest.fn(() => Promise.resolve(null)),
            }));

            const wordId = 1;
            const languageCode = 'kn';
            const translationText = 'ಕನ್ನಡ';

            await expect(addTranslation(wordId, languageCode, translationText)).rejects.toThrow(); // Or check for specific error if thrown by mock
        });

        it('should throw an error if insertion fails', async () => {
            const wordId = 1;
            const languageCode = 'kn';
            const translationText = 'ಕನ್ನಡ';
            const mockError = new Error('Database insertion failed');

            mockDB.execAsync.mockRejectedValue(mockError);

            await expect(addTranslation(wordId, languageCode, translationText)).rejects.toThrow(mockError);
        });
    });

    describe('getTranslationsByWordId', () => {
        it('should return an array of translations for a given word ID', async () => {
            const wordId = 1;
            const mockTranslations: Translation[] = [
                { id: 1, word_id: wordId, language_code: 'kn', translation_text: 'ಕನ್ನಡ' },
                { id: 2, word_id: wordId, language_code: 'hi', translation_text: 'कन्नड़' },
            ];

            // Mock getAsync to return a result object with the array
            mockDB.getAsync.mockResolvedValue({ rows: { _array: mockTranslations } });

            const result = await getTranslationsByWordId(wordId);

            expect(result).toEqual(mockTranslations);
            expect(mockDB.getAsync).toHaveBeenCalledWith('SELECT * FROM translations WHERE word_id = ?', [wordId]);
        });

        it('should return an empty array if no translations are found', async () => {
            const wordId = 1;
            mockDB.getAsync.mockResolvedValue({ rows: { _array: [] } });

            const result = await getTranslationsByWordId(wordId);

            expect(result).toEqual([]);
            expect(mockDB.getAsync).toHaveBeenCalledWith('SELECT * FROM translations WHERE word_id = ?', [wordId]);
        });

        it('should return an empty array if database is not available', async () => {
            jest.mock('../src/db/database', () => ({
                getDatabase: jest.fn(() => Promise.resolve(null)),
            }));

            const wordId = 1;
            await expect(getTranslationsByWordId(wordId)).resolves.toEqual([]);
        });

        it('should return an empty array if fetching fails', async () => {
            const wordId = 1;
            const mockError = new Error('Database fetch failed');
            mockDB.getAsync.mockRejectedValue(mockError);

            const result = await getTranslationsByWordId(wordId);
            // Expecting empty array as per repository logic when error occurs
            expect(result).toEqual([]);
            expect(console.error).toHaveBeenCalledWith('Error fetching translations by word ID:', mockError);
        });
    });

    describe('getTranslationForWord', () => {
        it('should return a specific translation for a word and language', async () => {
            const wordId = 1;
            const languageCode = 'kn';
            const mockTranslation: Translation = { id: 1, word_id: wordId, language_code: languageCode, translation_text: 'ಕನ್ನಡ' };

            mockDB.getFirstAsync.mockResolvedValue(mockTranslation);

            const result = await getTranslationForWord(wordId, languageCode);

            expect(result).toEqual(mockTranslation);
            expect(mockDB.getFirstAsync).toHaveBeenCalledWith('SELECT * FROM translations WHERE word_id = ? AND language_code = ?', [wordId, languageCode]);
        });

        it('should return null if no translation is found for the given word and language', async () => {
            const wordId = 1;
            const languageCode = 'kn';
            mockDB.getFirstAsync.mockResolvedValue(null); // getFirstAsync returns null if not found

            const result = await getTranslationForWord(wordId, languageCode);

            expect(result).toBeNull();
            expect(mockDB.getFirstAsync).toHaveBeenCalledWith('SELECT * FROM translations WHERE word_id = ? AND language_code = ?', [wordId, languageCode]);
        });

        it('should return null if database is not available', async () => {
            jest.mock('../src/db/database', () => ({
                getDatabase: jest.fn(() => Promise.resolve(null)),
            }));

            const wordId = 1;
            const languageCode = 'kn';
            await expect(getTranslationForWord(wordId, languageCode)).resolves.toBeNull();
        });

        it('should return null if fetching fails', async () => {
            const wordId = 1;
            const languageCode = 'kn';
            const mockError = new Error('Database fetch failed');
            mockDB.getFirstAsync.mockRejectedValue(mockError);

            const result = await getTranslationForWord(wordId, languageCode);
            expect(result).toBeNull();
            expect(console.error).toHaveBeenCalledWith(`Error fetching translation for word ID ${wordId} and language ${languageCode}:`, mockError);
        });
    });
});
