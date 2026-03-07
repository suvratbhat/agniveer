// __tests__/database.test.ts

import * as SQLite from 'expo-sqlite';
import { getDatabase, closeDatabase } from '../src/db/database';
import schemaSql from '../src/db/schema.sql'; // Import schema for testing

// Mocking necessary modules
jest.mock('react-native', () => ({
  Platform: { OS: 'ios' }, // Default to a mobile OS for testing
}));

// Mock expo-asset if it were used for copying the DB file
// jest.mock('expo-asset', () => ({
//   Asset: {
//     fromModule: jest.fn(() => ({
//       downloadAsync: jest.fn(),
//       localUri: 'mock://asset/uri',
//     })),
//   },
// }));

// Mock expo-file-system
const mockGetInfoAsync = jest.fn();
const mockCopyAsync = jest.fn();
jest.mock('expo-file-system', () => ({
  getInfoAsync: mockGetInfoAsync,
  copyAsync: mockCopyAsync,
  documentDirectory: 'mock-doc-dir/', // Provide a mock document directory
}));

describe('Database Initialization and Management', () => {
  let mockDbInstance: SQLite.WebSQLDatabase;
  let mockOpenDatabase: jest.SpyInstance;
  let mockExecAsync: jest.Mock;
  let mockTransactionAsync: jest.Mock;
  let mockGetFirstAsync: jest.Mock; // Correctly added to mockDbInstance

  beforeEach(async () => { // Make beforeEach async to await closeDatabase
    // Reset mocks and clear history before each test
    jest.clearAllMocks();

    // Ensure any previous db instance is closed to reset state for each test
    await closeDatabase(); // Call closeDatabase first to ensure a clean state

    // Create a mock SQLite database instance for each test
    mockExecAsync = jest.fn();
    mockTransactionAsync = jest.fn(async (callback) => {
      const tx = {
        executeSqlAsync: jest.fn(async (sql, params) => {
          // Simulate successful SQL execution, return empty rows by default
          return [{ rows: [] }];
        }),
      };
      await callback(tx);
    });
    mockGetFirstAsync = jest.fn(); // Initialize mockGetFirstAsync

    mockDbInstance = {
      execAsync: mockExecAsync,
      transactionAsync: mockTransactionAsync,
      getFirstAsync: mockGetFirstAsync, // Correctly added to mockDbInstance
      close: jest.fn(), // Mock close method if it existed and was used
    } as any; // Use 'any' to satisfy SQLite.WebSQLDatabase type for mock

    // Mock SQLite.openDatabase to return our mockDbInstance
    // This spy is set up based on the actual import in database.ts
    // Ensure that 'expo-sqlite' module is correctly mocked for this spy to work
    mockOpenDatabase = jest.spyOn(SQLite, 'openDatabase').mockResolvedValue(mockDbInstance);

    // Default mock for getInfoAsync: simulate the database file NOT existing
    mockGetInfoAsync.mockResolvedValue({ exists: false });
  });

  afterEach(() => {
    // Restore original implementations after each test
    jest.restoreAllMocks();
  });

  it('should open the database and create schema if it does not exist', async () => {
    // Arrange: fileInfo.exists is false (default in beforeEach)
    // Mock execAsync to simulate FTS table not existing, triggering schema creation within getDatabase
    mockExecAsync.mockResolvedValue([]); // Simulate an empty result, meaning FTS table is missing

    // Act: Call getDatabase, which internally handles initialization and schema creation
    await getDatabase();

    // Assertions
    expect(mockOpenDatabase).toHaveBeenCalledWith('kidopedia.db'); // Should attempt to open the DB
    expect(mockGetInfoAsync).toHaveBeenCalledWith('mock-doc-dir/kidopedia.db'); // Check for file existence
    expect(mockExecAsync).toHaveBeenCalled(); // Should have been called to check for FTS table
    expect(mockTransactionAsync).toHaveBeenCalled(); // Schema application should be invoked
    expect(mockDbInstance.transactionAsync).toHaveBeenCalled(); // Ensure transaction was used
  });

  it('should open an existing database and apply FTS schema part if FTS table is missing', async () => {
    // Arrange: Database file exists, but FTS table is missing
    mockGetInfoAsync.mockResolvedValue({ exists: true }); // Simulate DB file existing
    mockExecAsync.mockResolvedValue([]); // Simulate FTS table missing

    // Act: Call getDatabase
    await getDatabase();

    // Assertions
    expect(mockOpenDatabase).toHaveBeenCalledWith('kidopedia.db');
    expect(mockGetInfoAsync).toHaveBeenCalledWith('mock-doc-dir/kidopedia.db');
    expect(mockExecAsync).toHaveBeenCalled(); // Check for FTS table
    expect(mockTransactionAsync).toHaveBeenCalled(); // Schema should be applied to add FTS table
  });

  it('should open an existing database and skip schema creation if FTS table already exists', async () => {
    // Arrange: Database file exists and FTS table exists
    mockGetInfoAsync.mockResolvedValue({ exists: true }); // Simulate DB file existing
    // Simulate FTS table existing by returning a non-empty result
    mockExecAsync.mockResolvedValue([{ rows: [{ name: 'words_fts' }] }]);

    // Act: Call getDatabase
    await getDatabase();

    // Assertions
    expect(mockOpenDatabase).toHaveBeenCalledWith('kidopedia.db');
    expect(mockGetInfoAsync).toHaveBeenCalledWith('mock-doc-dir/kidopedia.db');
    expect(mockExecAsync).toHaveBeenCalled(); // Check for FTS table
    expect(mockTransactionAsync).not.toHaveBeenCalled(); // Schema should NOT be applied
  });

  it('should throw an error if SQLite is not supported on the web platform', async () => {
    // Arrange: Mock Platform.OS to 'web'
    jest.spyOn(require('react-native'), 'Platform', 'get').mockReturnValue({ OS: 'web' });

    // Act & Assert: Expect an error to be thrown when calling getDatabase
    await expect(getDatabase()).rejects.toThrow('SQLite is not supported on the web platform.');
    expect(mockOpenDatabase).not.toHaveBeenCalled(); // DB should not be opened
    expect(mockGetInfoAsync).not.toHaveBeenCalled(); // File system checks should not happen
  });

  it('should return the same database instance if already initialized', async () => {
    // Arrange: Initialize the database once
    mockExecAsync.mockResolvedValue([]); // Ensure schema creation path
    await getDatabase(); // First call to initialize

    // Act: Get the database instance multiple times
    const firstDb = await getDatabase();
    await getDatabase(); // Call getDatabase again
    const secondDb = await getDatabase();

    // Assertions
    expect(mockOpenDatabase).toHaveBeenCalledTimes(1); // Should only be called once by the first getDatabase
    expect(firstDb).toBe(secondDb); // Should return the same instance
  });

  it('closeDatabase should nullify the database reference', async () => {
    // Arrange: Initialize the database
    mockExecAsync.mockResolvedValue([]);
    await getDatabase(); // Ensure db is set internally
    const initialDbInstance = await getDatabase(); // Get the instance

    // Act: Close the database
    await closeDatabase();

    // Assert: Calling getDatabase again should re-initialize it
    // This implies the internal `db` reference was cleared by closeDatabase.
    // We expect openDatabase to be called again.
    expect(mockOpenDatabase).toHaveBeenCalledTimes(1); // Initial call before close
    
    // Call getDatabase again to trigger re-initialization after close
    const dbAfterClose = await getDatabase();
    expect(mockOpenDatabase).toHaveBeenCalledTimes(2); // Should be called again after close
    expect(dbAfterClose).not.toBe(initialDbInstance); // Should be a new instance
  });

  // Test case for when the database file exists, but the schema needs to be applied from scratch (e.g., first run after schema update)
  it('should apply schema from scratch if db file exists but FTS is missing', async () => {
    // Arrange: Database file exists, but FTS table is missing
    mockGetInfoAsync.mockResolvedValue({ exists: true }); // DB file exists
    mockExecAsync.mockResolvedValue([]); // Simulate FTS table missing

    // Act: Call getDatabase
    await getDatabase();

    // Assertions
    expect(mockOpenDatabase).toHaveBeenCalledWith('kidopedia.db');
    expect(mockGetInfoAsync).toHaveBeenCalledWith('mock-doc-dir/kidopedia.db');
    expect(mockExecAsync).toHaveBeenCalled(); // Called to check FTS table
    expect(mockTransactionAsync).toHaveBeenCalled(); // Schema should be applied to add FTS
  });

  // Test case for error handling during DB opening or schema execution
  it('should throw an error if database initialization fails', async () => {
    // Arrange: Simulate an error during openDatabase
    const dbError = new Error('Failed to open database');
    mockOpenDatabase.mockRejectedValue(dbError);

    // Act & Assert: Expect getDatabase to fail
    await expect(getDatabase()).rejects.toThrow('Failed to open database');
    expect(mockGetInfoAsync).not.toHaveBeenCalled(); // If openDatabase fails, other steps might not be reached
  });
});
