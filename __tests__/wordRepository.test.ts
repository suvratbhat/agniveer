// __tests__/wordRepository.test.ts
import { Word, getTotalWords, getWordByIndex, getWordById, getWordsByDifficulty } from '../src/db/wordRepository';
// Mocking expo-sqlite and its database methods
jest.mock('expo-sqlite', () => ({
    openDatabaseAsync: jest.fn().mockResolvedValue({
        getFirstAsync: jest.fn(),
        getAllAsync: jest.fn(),
        runAsync: jest.fn(),
    }),
}));

// Mocking the database module that exports getDatabase
jest.mock('../src/db/database', () => ({
    getDatabase: jest.fn().mockResolvedValue({
        getFirstAsync: jest.fn(),
        getAllAsync: jest.fn(),
        runAsync: jest.fn(),
    }),
    runSql: jest.fn(), // Mocking runSql as well if it's used elsewhere
}));

// Mock data for words with difficulty levels
const mockWords: Word[] = [
    { id: 1, english_word: 'Apple', english_meaning: 'A fruit', audio_path: 'apple.mp3', difficulty_level: 1 },
    { id: 2, english_word: 'Ball', english_meaning: 'A round object', audio_path: 'ball.mp3', difficulty_level: 1 },
    { id: 3, english_word: 'Cat', english_meaning: 'A small animal', audio_path: 'cat.mp3', difficulty_level: 1 },
    { id: 4, english_word: 'Dog', english_meaning: 'A domestic animal', audio_path: 'dog.mp3', difficulty_level: 2 },
    { id: 5, english_word: 'Elephant', english_meaning: 'A large mammal', audio_path: 'elephant.mp3', difficulty_level: 2 },
    { id: 6, english_word: 'Fish', english_meaning: 'An aquatic animal', audio_path: 'fish.mp3', difficulty_level: 3 },
];

describe('wordRepository', () => {
    let mockGetDatabase: jest.Mock;
    let mockGetFirstAsync: jest.Mock;
    let mockGetAllAsync: jest.Mock;

    beforeEach(() => {
        // Reset mocks before each test
        jest.clearAllMocks();

        // Set up default mock implementations for database functions
        mockGetDatabase = require('../src/db/database').getDatabase as jest.Mock;
        const mockDb = {
            getFirstAsync: jest.fn(),
            getAllAsync: jest.fn(),
            runAsync: jest.fn(),
        };
        mockGetDatabase.mockResolvedValue(mockDb);
        mockGetFirstAsync = mockDb.getFirstAsync;
        mockGetAllAsync = mockDb.getAllAsync;
    });

    describe('getTotalWords', () => {
        it('should return the total count of all words when no difficulty is specified', async () => {
            mockGetFirstAsync.mockResolvedValue({ count: mockWords.length });
            const total = await getTotalWords();
            expect(total).toBe(mockWords.length);
            expect(mockGetFirstAsync).toHaveBeenCalledWith('SELECT COUNT(id) as count FROM words', []);
        });

        it('should return the count of words for a specific difficulty level', async () => {
            const difficulty1Count = mockWords.filter(w => w.difficulty_level === 1).length;
            mockGetFirstAsync.mockResolvedValue({ count: difficulty1Count });
            const total = await getTotalWords(1);
            expect(total).toBe(difficulty1Count);
            expect(mockGetFirstAsync).toHaveBeenCalledWith('SELECT COUNT(id) as count FROM words WHERE difficulty_level = ?', [1]);
        });

        it('should return 0 if the database is not available', async () => {
            mockGetDatabase.mockResolvedValue(null);
            const total = await getTotalWords();
            expect(total).toBe(0);
        });

        it('should return 0 if an error occurs during query', async () => {
            mockGetFirstAsync.mockRejectedValue(new Error('DB Error'));
            const total = await getTotalWords();
            expect(total).toBe(0);
        });
    });

    describe('getWordByIndex', () => {
        it('should return the word at a specific index when no difficulty is specified', async () => {
            const index = 2; // This should be 'Cat'
            mockGetFirstAsync.mockResolvedValue(mockWords[index]);
            const word = await getWordByIndex(index);
            expect(word).toEqual(mockWords[index]);
            expect(mockGetFirstAsync).toHaveBeenCalledWith('SELECT id, english_word, english_meaning, audio_path, difficulty_level FROM words ORDER BY id LIMIT 1 OFFSET ?', [index]);
        });

        it('should return the word at a specific index for a given difficulty level', async () => {
            const index = 1; // This should be 'Ball' in difficulty 1
            const difficultyLevel = 1;
            const filteredWords = mockWords.filter(w => w.difficulty_level === difficultyLevel);
            mockGetFirstAsync.mockResolvedValue(filteredWords[index]);
            const word = await getWordByIndex(index, difficultyLevel);
            expect(word).toEqual(filteredWords[index]);
            expect(mockGetFirstAsync).toHaveBeenCalledWith('SELECT id, english_word, english_meaning, audio_path, difficulty_level FROM words WHERE difficulty_level = ? ORDER BY id LIMIT 1 OFFSET ?', [difficultyLevel, index]);
        });

        it('should return null if the index is out of bounds', async () => {
            mockGetFirstAsync.mockResolvedValue(undefined);
            const word = await getWordByIndex(100);
            expect(word).toBeNull();
            expect(mockGetFirstAsync).toHaveBeenCalledWith('SELECT id, english_word, english_meaning, audio_path, difficulty_level FROM words ORDER BY id LIMIT 1 OFFSET ?', [100]);
        });

        it('should return null if the database is not available', async () => {
            mockGetDatabase.mockResolvedValue(null);
            const word = await getWordByIndex(0);
            expect(word).toBeNull();
        });
    });

    describe('getWordById', () => {
        it('should return the word with the specified ID', async () => {
            const id = 4; // 'Dog'
            mockGetFirstAsync.mockResolvedValue(mockWords.find(w => w.id === id));
            const word = await getWordById(id);
            expect(word).toEqual(mockWords.find(w => w.id === id));
            expect(mockGetFirstAsync).toHaveBeenCalledWith('SELECT id, english_word, english_meaning, audio_path, difficulty_level FROM words WHERE id = ?', [id]);
        });

        it('should return null if a word with the specified ID is not found', async () => {
            mockGetFirstAsync.mockResolvedValue(undefined);
            const word = await getWordById(999);
            expect(word).toBeNull();
            expect(mockGetFirstAsync).toHaveBeenCalledWith('SELECT id, english_word, english_meaning, audio_path, difficulty_level FROM words WHERE id = ?', [999]);
        });

        it('should accept difficultyLevel parameter but not use it for filtering', async () => {
            const id = 5; // 'Elephant'
            const difficultyLevel = 1; // Attempt to filter by difficulty 1, but ID lookup should ignore this
            mockGetFirstAsync.mockResolvedValue(mockWords.find(w => w.id === id));
            const word = await getWordById(id, difficultyLevel);
            expect(word).toEqual(mockWords.find(w => w.id === id));
            // Ensure the query does NOT include difficulty_level in WHERE clause
            expect(mockGetFirstAsync).toHaveBeenCalledWith('SELECT id, english_word, english_meaning, audio_path, difficulty_level FROM words WHERE id = ?', [id]);
        });

        it('should return null if the database is not available', async () => {
            mockGetDatabase.mockResolvedValue(null);
            const word = await getWordById(1);
            expect(word).toBeNull();
        });
    });

    describe('getWordsByDifficulty', () => {
        it('should return all words for a specific difficulty level', async () => {
            const difficultyLevel = 1;
            const wordsOfDifficulty1 = mockWords.filter(w => w.difficulty_level === difficultyLevel);
            mockGetAllAsync.mockResolvedValue(wordsOfDifficulty1);
            const words = await getWordsByDifficulty(difficultyLevel);
            expect(words).toEqual(wordsOfDifficulty1);
            expect(mockGetAllAsync).toHaveBeenCalledWith('SELECT id, english_word, english_meaning, audio_path, difficulty_level FROM words WHERE difficulty_level = ? ORDER BY id', [difficultyLevel]);
        });

        it('should return an empty array if no words are found for a difficulty level', async () => {
            const difficultyLevel = 99; // Non-existent level
            mockGetAllAsync.mockResolvedValue([]);
            const words = await getWordsByDifficulty(difficultyLevel);
            expect(words).toEqual([]);
            expect(mockGetAllAsync).toHaveBeenCalledWith('SELECT id, english_word, english_meaning, audio_path, difficulty_level FROM words WHERE difficulty_level = ? ORDER BY id', [difficultyLevel]);
        });

        it('should return an empty array if the database is not available', async () => {
            mockGetDatabase.mockResolvedValue(null);
            const words = await getWordsByDifficulty(1);
            expect(words).toEqual([]);
        });

        it('should return an empty array if an error occurs during query', async () => {
            mockGetAllAsync.mockRejectedValue(new Error('DB Error'));
            const words = await getWordsByDifficulty(1);
            expect(words).toEqual([]);
        });
    });
});
