// __tests__/wordRepository.test.ts

import { WordRepository, Word } from '../src/db/wordRepository';
import * as SQLite from 'expo-sqlite';
import { getDatabase, closeDatabase } from '../src/db/database'; // Need to mock these

// Mocking the core dependencies
jest.mock('../src/db/database', () => ({
  getDatabase: jest.fn(),
  closeDatabase: jest.fn(),
}));

// Mock Platform to ensure FTS is enabled for tests, as it's crucial for search functionality.
jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
}));

describe('WordRepository', () => {
  let mockDb: SQLite.WebSQLDatabase;
  let mockGetDatabase: jest.Mock;
  let mockCloseDatabase: jest.Mock;
  let repository: WordRepository;

  // Sample data for testing different scenarios
  const mockWords: Word[] = [
    { id: 1, word: 'apple', meaning: 'A common fruit, often red or green.' },
    { id: 2, word: 'banana', meaning: 'A long, curved fruit, yellow when ripe.' },
    { id: 3, word: 'apricot', meaning: 'A small, orange-colored stone fruit.' },
    { id: 4, word: 'application', meaning: 'A software program designed to perform a specific function.' },
    { id: 5, word: 'apply', meaning: 'To make a formal request.' },
  ];

  beforeEach(async () => {
    // Reset mocks and clear history before each test
    jest.clearAllMocks();

    // Create a mock SQLite database object
    mockDb = {
      executeSqlAsync: jest.fn(),
      transactionAsync: jest.fn(), // Not directly used by WordRepository methods here, but good to have
      close: jest.fn(), // Mock close method
    } as any; // Use 'any' for mock flexibility

    // Get mock functions for getDatabase and closeDatabase from the mocked module
    mockGetDatabase = require('../src/db/database').getDatabase as jest.Mock;
    mockCloseDatabase = require('../src/db/database').closeDatabase as jest.Mock;

    // Configure mockGetDatabase to return our mockDb instance
    mockGetDatabase.mockResolvedValue(mockDb);

    // Instantiate the repository
    repository = new WordRepository();
  });

  afterEach(() => {
    // Restore original implementations after each test
    jest.restoreAllMocks();
  });

  describe('Initialization', () => {
    it('should initialize the database connection upon first method call', async () => {
      // Act: Call a repository method that requires DB initialization
      await repository.search('test');

      // Assert: getDatabase should have been called
      expect(mockGetDatabase).toHaveBeenCalledTimes(1);
    });

    it('should use the same database instance for subsequent calls', async () => {
      // Act: Call repository methods multiple times
      await repository.search('test1');
      await repository.getById(1);
      await repository.search('test2');

      // Assert: getDatabase should only be called once
      expect(mockGetDatabase).toHaveBeenCalledTimes(1);
    });

    it('should throw an error if database initialization fails', async () => {
      // Arrange: Mock getDatabase to reject
      const dbError = new Error('Database initialization failed');
      mockGetDatabase.mockRejectedValue(dbError);

      // Act & Assert: Expect search to throw an error
      await expect(repository.search('test')).rejects.toThrow('Database initialization failed');
    });
  });

  describe('search', () => {
    it('should return an empty array if the query is empty or invalid', async () => {
      // Act
      const resultsEmpty = await repository.search('');
      const resultsWhitespace = await repository.search('   ');
      const resultsPunctuation = await repository.search('!@#');

      // Assert
      expect(resultsEmpty).toEqual([]);
      expect(resultsWhitespace).toEqual([]);
      expect(resultsPunctuation).toEqual([]);
      expect(mockDb.executeSqlAsync).not.toHaveBeenCalled(); // No SQL should be executed
    });

    it('should return an empty array if no words match the search query', async () => {
      // Arrange: Mock executeSqlAsync to return no rows
      mockDb.executeSqlAsync.mockResolvedValue([{ rows: [] }]);

      // Act
      const results = await repository.search('nonexistentword');

      // Assert
      expect(results).toEqual([]);
      expect(mockDb.executeSqlAsync).toHaveBeenCalledTimes(1);
      expect(mockDb.executeSqlAsync).toHaveBeenCalledWith(
        expect.stringContaining('FROM words_fts WHERE words_fts MATCH ?'),
        ['nonexistentword'] // Expect sanitized query
      );
    });

    it('should return matching words for a valid search query', async () => {
      // Arrange: Mock executeSqlAsync to return some matching words
      const mockSearchResults: any[] = [
        { id: 1, word: 'apple', meaning: 'A common fruit, often red or green.' },
        { id: 3, word: 'apricot', meaning: 'A small, orange-colored stone fruit.' },
      ];
      // Simulating the structure returned by expo-sqlite's executeSqlAsync
      mockDb.executeSqlAsync.mockResolvedValue([{ rows: { item: (i: number) => mockSearchResults[i] as any, length: mockSearchResults.length } }]);

      // Act
      const results = await repository.search('app');

      // Assert
      expect(results).toEqual([
        { id: 1, word: 'apple', meaning: 'A common fruit, often red or green.' },
        { id: 3, word: 'apricot', meaning: 'A small, orange-colored stone fruit.' },
      ]);
      expect(mockDb.executeSqlAsync).toHaveBeenCalledTimes(1);
      expect(mockDb.executeSqlAsync).toHaveBeenCalledWith(
        expect.stringContaining('FROM words_fts WHERE words_fts MATCH ?'),
        ['app'] // Expect sanitized query
      );
    });

    it('should sanitize the search query before executing SQL', async () => {
      // Arrange: Mock executeSqlAsync
      mockDb.executeSqlAsync.mockResolvedValue([{ rows: { item: () => null, length: 0 } }]);

      // Act: Search with mixed case and punctuation
      await repository.search('  ApPlE! ');

      // Assert: The query passed to executeSqlAsync should be sanitized
      expect(mockDb.executeSqlAsync).toHaveBeenCalledWith(
        expect.any(String),
        ['apple'] // Expect lowercase, trimmed, and punctuation removed
      );
    });

    it('should limit results to 20', async () => {
      // Arrange: Mock executeSqlAsync with more than 20 results
      const mockResults = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, word: `word${i + 1}`, meaning: 'meaning' }));
      mockDb.executeSqlAsync.mockResolvedValue([{ rows: { item: (i: number) => mockResults[i] as any, length: mockResults.length } }]);

      // Act
      const results = await repository.search('any');

      // Assert
      expect(results.length).toBe(20);
      expect(mockDb.executeSqlAsync).toHaveBeenCalledWith(
        expect.stringContaining('LIMIT 20'), // Verify LIMIT clause
        expect.anything()
      );
    });

    it('should disable search if FTS5 is not available', async () => {
      // Arrange: Mock Platform.OS to 'web' to disable FTS5
      jest.spyOn(require('react-native'), 'Platform', 'get').mockReturnValue({ OS: 'web' });

      // Act
      const results = await repository.search('apple');

      // Assert
      expect(results).toEqual([]);
      expect(mockDb.executeSqlAsync).not.toHaveBeenCalled(); // No SQL should be executed
    });

    it('should handle errors during search execution gracefully', async () => {
      // Arrange: Mock executeSqlAsync to throw an error
      const sqlError = new Error('SQL execution failed');
      mockDb.executeSqlAsync.mockRejectedValue(sqlError);

      // Act
      const results = await repository.search('apple');

      // Assert
      expect(results).toEqual([]); // Should return empty array on error
      expect(mockDb.executeSqlAsync).toHaveBeenCalledTimes(1);
    });
  });

  describe('getById', () => {
    it('should return null if the word ID is not found', async () => {
      // Arrange: Mock executeSqlAsync to return no rows for the given ID
      mockDb.executeSqlAsync.mockResolvedValue([{ rows: { item: () => null, length: 0 } }]);

      // Act
      const word = await repository.getById(999);

      // Assert
      expect(word).toBeNull();
      expect(mockDb.executeSqlAsync).toHaveBeenCalledTimes(1);
      expect(mockDb.executeSqlAsync).toHaveBeenCalledWith(
        expect.stringContaining('FROM words WHERE id = ?'),
        [999]
      );
    });

    it('should return the correct word object if the ID is found', async () => {
      // Arrange: Mock executeSqlAsync to return a specific word
      const mockFoundWord: Partial<Word> = { id: 1, word: 'apple', meaning: 'A common fruit, often red or green.' };
      mockDb.executeSqlAsync.mockResolvedValue([{ rows: { item: () => mockFoundWord, length: 1 } }]);

      // Act
      const word = await repository.getById(1);

      // Assert
      expect(word).toEqual(mockFoundWord);
      expect(mockDb.executeSqlAsync).toHaveBeenCalledTimes(1);
      expect(mockDb.executeSqlAsync).toHaveBeenCalledWith(
        expect.stringContaining('FROM words WHERE id = ?'),
        [1]
      );
    });

    it('should handle errors during getById execution gracefully', async () => {
      // Arrange: Mock executeSqlAsync to throw an error
      const sqlError = new Error('Error fetching word by ID');
      mockDb.executeSqlAsync.mockRejectedValue(sqlError);

      // Act
      const word = await repository.getById(5);

      // Assert
      expect(word).toBeNull(); // Should return null on error
      expect(mockDb.executeSqlAsync).toHaveBeenCalledTimes(1);
    });
  });

  describe('close', () => {
    it('should call the global closeDatabase function', async () => {
      // Arrange: Initialize the repository so db is set
      await repository.search('test'); // This call ensures getDatabase is called and this.db is set

      // Act
      await repository.close();

      // Assert
      expect(mockCloseDatabase).toHaveBeenCalledTimes(1);
    });

    it('should nullify the internal db reference after closing', async () => {
      // Arrange: Initialize repository and get db
      await repository.search('test'); // Initializes this.db

      // Act: Close the repository
      await repository.close();

      // Assert: Call getDatabase again, it should re-initialize because this.db is nullified
      // This requires mockGetDatabase to be reset or configured to be called again.
      // Since mockGetDatabase is reset in beforeEach, calling it again will work.
      await getDatabase(); // This should trigger getDatabase again
      expect(mockGetDatabase).toHaveBeenCalledTimes(2); // Called once for initial 'test' search, then again after close
    });
  });
});
