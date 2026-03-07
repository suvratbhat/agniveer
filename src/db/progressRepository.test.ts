import { getDatabase } from '../db/database'; // We'll mock this
import { initializeSpellingProgressTable, addOrUpdateSpellingProgress, getSpellingProgressForWord, getAllSpellingProgress } from '../db/progressRepository';

// Mock the SQLite Database object and its methods
// In a real project, you'd use a library like jest-expo-sqlite or similar for actual mocking.
// For this exercise, we'll simulate the behavior.
const mockDb = {
    runAsync: jest.fn(),
    getAsync: jest.fn(),
    getAllAsync: jest.fn(),
    execAsync: jest.fn(),
    getFirstAsync: jest.fn(), // Added for clarity with current repo code
};

// Mock getDatabase to return our mockDb object
jest.mock('../db/database', () => ({
    getDatabase: jest.fn(() => Promise.resolve(mockDb)),
}));

// Helper to reset mocks before each test
beforeEach(() => {
    jest.clearAllMocks();
});

describe('progressRepository', () => {

    describe('initializeSpellingProgressTable', () => {
        it('should create the spelling_progress table if it does not exist', async () => {
            // Simulate table not existing by making getFirstAsync return null
            mockDb.getFirstAsync.mockResolvedValue(null);
            await initializeSpellingProgressTable();

            // Expect runAsync to be called with the CREATE TABLE IF NOT EXISTS statement
            expect(mockDb.runAsync).toHaveBeenCalledWith(expect.stringContaining('CREATE TABLE IF NOT EXISTS spelling_progress'));
        });

        it('should not attempt to create the table if it already exists', async () => {
            // Simulate table existing by making getFirstAsync return a truthy value
            mockDb.getFirstAsync.mockResolvedValue({ name: 'spelling_progress' });
            await initializeSpellingProgressTable();

            // Ensure runAsync is NOT called if table exists
            expect(mockDb.runAsync).not.toHaveBeenCalled();
        });

        it('should handle errors during table creation', async () => {
            const error = new Error('DB creation failed');
            mockDb.getFirstAsync.mockResolvedValue(null); // Table doesn't exist
            mockDb.runAsync.mockRejectedValue(error); // Simulate error during creation

            await expect(initializeSpellingProgressTable()).rejects.toThrow('DB creation failed');
        });
    });

    describe('addOrUpdateSpellingProgress', () => {
        const wordId = 1;
        const isCorrect = true;
        const now = new Date().toISOString(); // Mock current time

        // Mock Date.now() to control the timestamp
        const realDate = Date;
        beforeAll(() => {
            global.Date = class extends Date {
                constructor(dateString?: string) {
                    if (dateString) {
                        super(dateString);
                    } else {
                        super(now); // Use our mocked time
                    }
                }
                toISOString() { return now; }
            } as DateConstructor;
        });
        afterAll(() => {
            global.Date = realDate; // Restore original Date object
        });

        it('should insert a new record if no progress exists', async () => {
            mockDb.getAsync.mockResolvedValue(undefined); // No existing record
            mockDb.runAsync.mockResolvedValue({ changes: 1 }); // Simulate successful insert
            mockDb.getAsync.mockResolvedValueOnce({ // Mock the final fetch
                id: 1, word_id: wordId, quiz_type: 'spelling', attempts: 1, correctArrangements: 1, lastAttemptAt: now
            });

            const progress = await addOrUpdateSpellingProgress(wordId, isCorrect);

            expect(mockDb.getAsync).toHaveBeenCalledWith('SELECT * FROM spelling_progress WHERE word_id = ?', [wordId]);
            expect(mockDb.runAsync).toHaveBeenCalledWith(
                'INSERT INTO spelling_progress (word_id, quiz_type, attempts, correctArrangements, lastAttemptAt) VALUES (?, ?, ?, ?, ?)',
                [wordId, 'spelling', 1, 1, now]
            );
            expect(progress).toEqual({ id: 1, word_id: wordId, quiz_type: 'spelling', attempts: 1, correctArrangements: 1, lastAttemptAt: now });
        });

        it('should update an existing record if progress exists', async () => {
            const existingProgress = {
                id: 1, word_id: wordId, quiz_type: 'spelling', attempts: 5, correctArrangements: 3, lastAttemptAt: '2023-01-01T10:00:00.000Z'
            };
            mockDb.getAsync.mockResolvedValueOnce(existingProgress); // Existing record
            mockDb.runAsync.mockResolvedValue({ changes: 1 }); // Simulate successful update
            mockDb.getAsync.mockResolvedValueOnce({ // Mock the final fetch
                id: 1, word_id: wordId, quiz_type: 'spelling', attempts: 6, correctArrangements: 4, lastAttemptAt: now
            });

            const progress = await addOrUpdateSpellingProgress(wordId, isCorrect); // New attempt, correct

            expect(mockDb.getAsync).toHaveBeenCalledWith('SELECT * FROM spelling_progress WHERE word_id = ?', [wordId]);
            expect(mockDb.runAsync).toHaveBeenCalledWith(
                'UPDATE spelling_progress SET attempts = ?, correctArrangements = ?, lastAttemptAt = ? WHERE word_id = ?',
                [existingProgress.attempts + 1, existingProgress.correctArrangements + 1, now, wordId]
            );
            expect(progress).toEqual({ id: 1, word_id: wordId, quiz_type: 'spelling', attempts: 6, correctArrangements: 4, lastAttemptAt: now });
        });

        it('should correctly update counts for an incorrect attempt', async () => {
            const existingProgress = {
                id: 1, word_id: wordId, quiz_type: 'spelling', attempts: 5, correctArrangements: 3, lastAttemptAt: '2023-01-01T10:00:00.000Z'
            };
            mockDb.getAsync.mockResolvedValueOnce(existingProgress);
            mockDb.runAsync.mockResolvedValue({ changes: 1 });
            mockDb.getAsync.mockResolvedValueOnce({ // Mock the final fetch
                id: 1, word_id: wordId, quiz_type: 'spelling', attempts: 6, correctArrangements: 3, lastAttemptAt: now
            });

            const progress = await addOrUpdateSpellingProgress(wordId, false); // Incorrect attempt

            expect(mockDb.runAsync).toHaveBeenCalledWith(
                expect.any(String),
                [existingProgress.attempts + 1, existingProgress.correctArrangements, now, wordId] // Correct arrangements should not increase
            );
            expect(progress.correctArrangements).toBe(3);
        });

        it('should handle errors during insertion/update', async () => {
            mockDb.getAsync.mockResolvedValue(undefined);
            const error = new Error('DB write error');
            mockDb.runAsync.mockRejectedValue(error);

            await expect(addOrUpdateSpellingProgress(wordId, isCorrect)).rejects.toThrow('DB write error');
        });

        it('should handle errors during fetching after update', async () => {
            mockDb.getAsync.mockResolvedValue(undefined);
            mockDb.runAsync.mockResolvedValue({ changes: 1 });
            const error = new Error('DB fetch error');
            mockDb.getAsync.mockRejectedValueOnce(error); // Mock error on the second getAsync

            await expect(addOrUpdateSpellingProgress(wordId, isCorrect)).rejects.toThrow('DB fetch error');
        });
    });

    describe('getSpellingProgressForWord', () => {
        const wordId = 1;

        it('should return progress if found', async () => {
            const mockProgress = {
                id: 1, word_id: wordId, quiz_type: 'spelling', attempts: 10, correctArrangements: 7, lastAttemptAt: '2023-10-26T10:00:00.000Z'
            };
            mockDb.getAsync.mockResolvedValue(mockProgress);

            const progress = await getSpellingProgressForWord(wordId);

            expect(mockDb.getAsync).toHaveBeenCalledWith('SELECT * FROM spelling_progress WHERE word_id = ?', [wordId]);
            expect(progress).toEqual(mockProgress);
        });

        it('should return undefined if no progress found', async () => {
            mockDb.getAsync.mockResolvedValue(undefined);

            const progress = await getSpellingProgressForWord(wordId);

            expect(mockDb.getAsync).toHaveBeenCalledWith('SELECT * FROM spelling_progress WHERE word_id = ?', [wordId]);
            expect(progress).toBeUndefined();
        });

        it('should handle errors during fetch', async () => {
            const error = new Error('DB fetch error');
            mockDb.getAsync.mockRejectedValue(error);

            await expect(getSpellingProgressForWord(wordId)).rejects.toThrow('DB fetch error');
        });
    });

    describe('getAllSpellingProgress', () => {
        it('should return all progress records', async () => {
            const mockProgressList = [
                { id: 1, word_id: 1, quiz_type: 'spelling', attempts: 10, correctArrangements: 7, lastAttemptAt: '2023-10-26T10:00:00.000Z' },
                { id: 2, word_id: 2, quiz_type: 'spelling', attempts: 3, correctArrangements: 1, lastAttemptAt: '2023-10-25T10:00:00.000Z' },
            ];
            mockDb.getAllAsync.mockResolvedValue(mockProgressList);

            const progressList = await getAllSpellingProgress();

            expect(mockDb.getAllAsync).toHaveBeenCalledWith('SELECT * FROM spelling_progress');
            expect(progressList).toEqual(mockProgressList);
        });

        it('should return an empty array if no records exist', async () => {
            mockDb.getAllAsync.mockResolvedValue([]);

            const progressList = await getAllSpellingProgress();

            expect(mockDb.getAllAsync).toHaveBeenCalledWith('SELECT * FROM spelling_progress');
            expect(progressList).toEqual([]);
        });

        it('should handle errors during fetch', async () => {
            const error = new Error('DB fetch error');
            mockDb.getAllAsync.mockRejectedValue(error);

            await expect(getAllSpellingProgress()).rejects.toThrow('DB fetch error');
        });
    });
});
