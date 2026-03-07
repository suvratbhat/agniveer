// src/db/database.ts

import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import { Asset } from 'expo-asset'; // Required for loading assets
import schemaSql from './schema.sql'; // Import schema as a string

// Define the name of the database file
const DATABASE_NAME = 'kidopedia.db';

let db: SQLite.WebSQLDatabase | null = null;

/**
 * Initializes the SQLite database.
 * If the database file does not exist, it will be created and seeded from schema.sql.
 * In a production scenario, it would copy 'kidopedia.db' from assets.
 * @returns A promise that resolves with the SQLiteDatabase instance.
 */
export const initializeDatabase = async (): Promise<SQLite.WebSQLDatabase> => {
  if (db) {
    return db;
  }

  let dbPath = DATABASE_NAME;

  if (Platform.OS !== 'web') {
    const dbDir = FileSystem.documentDirectory;
    if (!dbDir) {
      throw new Error('Could not get document directory for database storage.');
    }
    dbPath = `${dbDir}${DATABASE_NAME}`;

    const fileInfo = await FileSystem.getInfoAsync(dbPath);

    if (!fileInfo.exists) {
      console.log(`Database ${DATABASE_NAME} not found at ${dbPath}. Creating schema.`);

      // In a production app, you would copy the pre-built database file from assets:
      // try {
      //   // Ensure Asset is imported and used correctly if kidopedia.db is in assets/
      //   const asset = Asset.fromModule(require('../../assets/kidopedia.db'));
      //   await asset.downloadAsync();
      //   await FileSystem.copyAsync({ from: asset.localUri!, to: dbPath });
      //   console.log('Pre-built database copied from assets.');
      //   // Re-open the database now that it's copied
      //   db = await SQLite.openDatabase(DATABASE_NAME); // Opens in app's document dir
      // } catch (assetError) {
      //   console.error('Failed to copy database from assets:', assetError);
      //   // Fallback to creating schema if asset copy fails
      //   console.log('Falling back to creating schema directly.');
      //   db = await SQLite.openDatabase(DATABASE_NAME); // Opens in app's document dir
      //   await executeSchema(db);
      // }

      // For this implementation, since we don't have the actual kidopedia.db asset,
      // we will create the schema directly.
      db = await SQLite.openDatabase(DATABASE_NAME); // Opens in app's document dir
      await executeSchema(db);
      console.log('Database schema created.');

    } else {
      // Database file exists, open it.
      console.log(`Database ${DATABASE_NAME} found at ${dbPath}. Opening.`);
      db = await SQLite.openDatabase(DATABASE_NAME); // Opens in app's document dir

      // Optional: Check for schema versioning or apply migrations if schema is updated.
      // For simplicity in this greenfield setup, we assume the schema is correct if the file exists.
      // A more robust approach would involve a version number in the DB and comparing it to
      // the schemaSql version.
      // Let's add a check to ensure FTS table is present, as it's critical for search.
      const result = await db.execAsync(`
        SELECT name FROM sqlite_master WHERE type='table' AND name='words_fts';
      `);
      if (result.length === 0 || result[0].rows.length === 0) {
        console.log('FTS table not found in existing DB, applying FTS schema part.');
        await executeSchema(db);
      } else {
        console.log('Database and FTS table already exist.');
      }
    }
  } else {
    // Web platform - no direct SQLite file support.
    // In a real web app, you'd use IndexedDB, PouchDB, or a WASM SQLite build.
    throw new Error('SQLite is not supported on the web platform.');
  }

  return db;
};

/**
 * Executes the SQL schema script.
 * @param currentDb The SQLiteDatabase instance.
 */
const executeSchema = async (currentDb: SQLite.WebSQLDatabase) => {
  // Split schemaSql by semicolon to execute statements individually.
  // This is a basic split; more complex SQL might need more robust parsing.
  const statements = schemaSql.split(';').map(s => s.trim()).filter(s => s.length > 0);

  // Use a transaction for safety during schema execution
  await currentDb.transactionAsync(async (tx) => {
    for (const statement of statements) {
      await tx.executeSqlAsync(statement);
    }
  });
  console.log('Schema applied successfully.');
};

/**
 * Closes the database connection by nullifying the reference.
 * Expo-sqlite manages the underlying native connection.
 */
export const closeDatabase = async () => {
  if (db) {
    // In expo-sqlite, there's no explicit close method for the native connection.
    // Nullifying the reference helps in garbage collection and signals intent to disconnect.
    db = null;
    console.log('Database connection reference nullified.');
  }
};

/**
 * Gets the singleton database instance, ensuring it's initialized.
 * @returns A promise that resolves with the initialized SQLiteDatabase instance.
 */
export const getDatabase = async (): Promise<SQLite.WebSQLDatabase> => {
  if (!db) {
    await initializeDatabase();
  }
  if (!db) {
    // This should not happen if initializeDatabase completes successfully.
    throw new Error('Database could not be initialized.');
  }
  return db;
};
