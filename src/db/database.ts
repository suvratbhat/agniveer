// src/db/database.ts
import * as SQLite from 'expo-sqlite';

const SCHEMA_VERSION = 1;

let db: SQLite.WebSQLDatabase | null = null;

export const getDatabase = async () => {
    if (db === null) {
        db = SQLite.openDatabase('kidopedia.db');
        // Check and migrate schema if necessary
        const result = await db.execAsync(`PRAGMA user_version;`);
        const userVersion = result?.[0]?.rows?.[0]?.['user_version'] ?? 0;

        if (userVersion < SCHEMA_VERSION) {
            // Apply schema changes
            await db.execAsync(`
                -- Add words table if it doesn't exist (for initial setup if schema.sql wasn't applied directly)
                CREATE TABLE IF NOT EXISTS words (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    english_word TEXT NOT NULL UNIQUE,
                    english_meaning TEXT NOT NULL
                );

                -- Add translations table if it doesn't exist
                CREATE TABLE IF NOT EXISTS translations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    word_id INTEGER NOT NULL,
                    language_code TEXT NOT NULL, -- 'kn' for Kannada, 'hi' for Hindi
                    translation_text TEXT NOT NULL,
                    FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE
                );
            `);
            await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
        }
    }
    return db;
};

export const initializeDatabase = async () => {
    const database = await getDatabase();
    // This function could be used to run SQL scripts for initial data seeding
    // For now, we just ensure the database is open.
    console.log('Database initialized.');
};
