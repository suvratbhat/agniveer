// __tests__/favoritesRepository.test.ts

// Mock console.error to check if it's called during error handling
const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

// Declare mockDb in the outer scope so it can be accessed by beforeEach
let mockDb: any;
let mockGetDatabase: jest.Mock;
let mockRunSql: jest.Mock;

// Mock the module containing getDatabase and runSql
jest.mock('../src/db/database', () => {
  // Define the mock DB object and its methods inside the mock factory
  const mockDbInstance = {
    execAsync: jest.fn(),
    getFirstAsync: jest.fn(),
    getAllAsync: jest.fn(),
    runAsync: jest.fn(),
  };
  mockDb = mockDbInstance; // Assign to the outer scope variable 'mockDb'

  // Define the mock getDatabase function
  const mockGetDatabaseFunc = jest.fn(() => Promise.resolve(mockDbInstance));
  const mockRunSqlFunc = jest.fn();

  // Return the mocked exports
  return {
    getDatabase: mockGetDatabaseFunc,
    runSql: mockRunSqlFunc,
  };
});

// Import the mocked functions from the module after jest.mock has been processed
import { getDatabase, runSql } from '../src/db/database';

// Import the functions to test and necessary types
import { addFavorite, removeFavorite, getFavorites, isFavorite, FavoriteWord } from '../src/db/favoritesRepository';
import { Word } from '../src/db/wordRepository';

// Mock Word data
const mockWord1: Word = { id: 1, english_word: 'Apple', english_meaning: 'A fruit', audio_path: 'apple.mp3' };
const mockWord2: Word = { id: 2, english_word: 'Banana', english_meaning: 'A yellow fruit', audio_path: 'banana.mp3' };

// Mock timestamps
const now = new Date();
const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

// Mock FavoriteWord objects (these will be returned by getFavorites)
// Ensure they match the structure returned by the repository's query
const mockFavoriteWord1WithDetails: FavoriteWord = {
  id: mockWord1.id,
  english_word: mockWord1.english_word,
  english_meaning: mockWord1.english_meaning,
  audio_path: mockWord1.audio_path,
  added_at: now.toISOString(),
};
const mockFavoriteWord2WithDetails: FavoriteWord = {
  id: mockWord2.id,
  english_word: mockWord2.english_word,
  english_meaning: mockWord2.english_meaning,
  audio_path: mockWord2.audio_path,
  added_at: yesterday.toISOString(),
};

describe('favoritesRepository', () => {
  beforeEach(() => {
    // Reset mocks before each test to ensure isolation
    jest.clearAllMocks();

    // Configure the imported mocked getDatabase to return the mockDb instance
    // getDatabase here refers to the mocked function imported after jest.mock
    getDatabase.mockResolvedValue(mockDb);

    // Configure the methods of the mockDb object
    mockDb.runAsync.mockResolvedValue({ changes: 1 }); // Default success for INSERT/DELETE
    mockDb.getFirstAsync.mockResolvedValue(null);   // Default to no result for SELECT (e.g., isFavorite)
    mockDb.getAllAsync.mockResolvedValue([]);       // Default to empty array for SELECT (e.g., getFavorites)
    // mockDb.execAsync is not directly used by these functions, but can be mocked if needed.
    // mockDb.execAsync.mockResolvedValue([]);

    consoleErrorSpy.mockClear(); // Clear spy calls
  });

  afterAll(() => {
    // Restore console.error spy after all tests are done
    consoleErrorSpy.mockRestore();
  });

  // Test Case 1: Happy Path - Add a favorite
  it('addFavorite should add a word to the favorites table using INSERT OR IGNORE', async () => {
    await addFavorite(mockWord1.id, now);

    expect(getDatabase).toHaveBeenCalledTimes(1); // Check if the mocked getDatabase was called
    expect(mockDb.runAsync).toHaveBeenCalledTimes(1);
    expect(mockDb.runAsync).toHaveBeenCalledWith(
      'INSERT OR IGNORE INTO user_favorites (word_id, added_at) VALUES (?, ?)',
      [mockWord1.id, now.toISOString()]
    );
  });

  // Test Case 2: Edge Case - Add a word that is already a favorite
  // INSERT OR IGNORE should prevent duplicates and not report changes.
  it('addFavorite should handle already favorited words gracefully (no changes reported)', async () => {
    mockDb.runAsync.mockResolvedValueOnce({ changes: 0 }); // Simulate no change because it's a duplicate

    const result = await addFavorite(mockWord1.id, now);

    expect(result).toBe(true); // addFavorite should still return true on success, even if 0 changes
    expect(mockDb.runAsync).toHaveBeenCalledTimes(1);
    expect(mockDb.runAsync).toHaveBeenCalledWith(
      'INSERT OR IGNORE INTO user_favorites (word_id, added_at) VALUES (?, ?)',
      [mockWord1.id, now.toISOString()]
    );
  });

  // Test Case 3: Error Handling - addFavorite fails due to DB error
  it('addFavorite should return false and log error if database operation fails', async () => {
    const dbError = new Error('Simulated database write error');
    mockDb.runAsync.mockRejectedValue(dbError);

    const result = await addFavorite(mockWord1.id, now);

    expect(result).toBe(false);
    expect(consoleErrorSpy).toHaveBeenCalledWith(`Error adding favorite for word ID ${mockWord1.id}:`, dbError);
  });

  // Test Case 4: Happy Path - Remove an existing favorite
  it('removeFavorite should remove a word from the favorites table', async () => {
    await removeFavorite(mockWord1.id);

    expect(getDatabase).toHaveBeenCalledTimes(1);
    expect(mockDb.runAsync).toHaveBeenCalledTimes(1);
    expect(mockDb.runAsync).toHaveBeenCalledWith('DELETE FROM user_favorites WHERE word_id = ?', [mockWord1.id]);
  });

  // Test Case 5: Edge Case - Remove a word that is not a favorite
  it('removeFavorite should return false if the word was not found and 0 changes were made', async () => {
    mockDb.runAsync.mockResolvedValueOnce({ changes: 0 }); // Simulate no rows deleted

    const result = await removeFavorite(mockWord1.id);

    expect(result).toBe(false);
    expect(mockDb.runAsync).toHaveBeenCalledTimes(1);
  });

  // Test Case 6: Error Handling - removeFavorite fails due to DB error
  it('removeFavorite should return false and log error if database operation fails', async () => {
    const dbError = new Error('Simulated database delete error');
    mockDb.runAsync.mockRejectedValue(dbError);

    const result = await removeFavorite(mockWord1.id);

    expect(result).toBe(false);
    expect(consoleErrorSpy).toHaveBeenCalledWith(`Error removing favorite for word ID ${mockWord1.id}:`, dbError);
  });

  // Test Case 7: Happy Path - Get all favorites
  it('getFavorites should retrieve all favorited words, joined with details, sorted by added_at DESC', async () => {
    // Order matters here: mockWord1 is newer, mockWord2 is older.
    // The query sorts DESC, so mockWord1 should appear first.
    const mockFavoritesData: FavoriteWord[] = [
      mockFavoriteWord1WithDetails, // Newer
      mockFavoriteWord2WithDetails, // Older
    ];
    mockDb.getAllAsync.mockResolvedValue(mockFavoritesData);

    const favorites = await getFavorites();

    expect(getDatabase).toHaveBeenCalledTimes(1);
    expect(mockDb.getAllAsync).toHaveBeenCalledTimes(1);
    // Verify the SQL query was called correctly
    expect(mockDb.getAllAsync).toHaveBeenCalledWith(expect.stringContaining('SELECT'));
    expect(mockDb.getAllAsync).toHaveBeenCalledWith(expect.stringContaining('FROM user_favorites uf'));
    expect(mockDb.getAllAsync).toHaveBeenCalledWith(expect.stringContaining('JOIN words w ON uf.word_id = w.id'));
    expect(mockDb.getAllAsync).toHaveBeenCalledWith(expect.stringContaining('ORDER BY uf.added_at DESC'));

    // Check the returned array and its order
    expect(favorites.length).toBe(2);
    expect(favorites[0].id).toBe(mockWord1.id); // Most recently added first
    expect(favorites[1].id).toBe(mockWord2.id);
    expect(favorites[0].english_word).toBe('Apple');
    expect(favorites[1].english_word).toBe('Banana');
  });

  // Test Case 8: Edge Case - Get favorites when there are none
  it('getFavorites should return an empty array if no favorites exist', async () => {
    mockDb.getAllAsync.mockResolvedValue([]); // Ensure it returns an empty array

    const favorites = await getFavorites();

    expect(favorites).toEqual([]);
  });

  // Test Case 9: Error Handling - getFavorites fails due to DB error
  it('getFavorites should return an empty array and log error if database operation fails', async () => {
    const dbError = new Error('Simulated database select error');
    mockDb.getAllAsync.mockRejectedValue(dbError);

    const favorites = await getFavorites();

    expect(favorites).toEqual([]);
    expect(consoleErrorSpy).toHaveBeenCalledWith('Error fetching favorites:', dbError);
  });

  // Test Case 10: Happy Path - isFavorite returns true
  it('isFavorite should return true if the word exists in user_favorites', async () => {
    // getFirstAsync should return a truthy value (like an object) if a row is found
    mockDb.getFirstAsync.mockResolvedValue({ id: 1 }); // Simulate finding a row for word ID 1

    const result = await isFavorite(mockWord1.id);

    expect(result).toBe(true);
    expect(getDatabase).toHaveBeenCalledTimes(1); // Check if the mocked getDatabase was called
    expect(mockDb.getFirstAsync).toHaveBeenCalledTimes(1);
    expect(mockDb.getFirstAsync).toHaveBeenCalledWith('SELECT 1 FROM user_favorites WHERE word_id = ?', [mockWord1.id]);
  });

  // Test Case 11: Edge Case - isFavorite returns false (word not favorited)
  it('isFavorite should return false if the word does not exist in user_favorites', async () => {
    mockDb.getFirstAsync.mockResolvedValue(null); // Simulate no row found

    const result = await isFavorite(mockWord1.id);

    expect(result).toBe(false);
    expect(mockDb.getFirstAsync).toHaveBeenCalledTimes(1);
  });

  // Test Case 12: Error Handling - isFavorite fails due to DB error
  it('isFavorite should return false and log error if database operation fails', async () => {
    const dbError = new Error('Simulated database select error');
    mockDb.getFirstAsync.mockRejectedValue(dbError);

    const result = await isFavorite(mockWord1.id);

    expect(result).toBe(false);
    expect(consoleErrorSpy).toHaveBeenCalledWith(`Error checking favorite status for word ID ${mockWord1.id}:`, dbError);
  });
});
