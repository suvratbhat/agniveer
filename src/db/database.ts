// src/db/database.ts
import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

export const getDatabase = async () => {
    if (db) {
        return db;
    }
    db = await SQLite.openDatabase('kidopedia.db');
    await createTables();
    return db;
};

const createTables = async () => {
    if (!db) return;

    // --- Ensure 'words' table exists and has 'audio_path' column ---
    try {
        // Check if 'words' table exists
        const tableExists = await db.getFirstAsync(`
            SELECT name FROM sqlite_master WHERE type='table' AND name='words';
        `);

        if (!tableExists) {
            // Create table if it doesn't exist
            await db.execAsync(`
                PRAGMA foreign_keys = ON;
                CREATE TABLE words (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    english_word TEXT NOT NULL UNIQUE,
                    english_meaning TEXT,
                    audio_path TEXT -- New column for audio file path
                );
            `);
            console.log("Created 'words' table.");
        } else {
            // Table exists, check for 'audio_path' column
            const columnExists = await db.getFirstAsync(`
                SELECT sql FROM sqlite_master WHERE name='words' AND sql LIKE '%audio_path%';
            `);
            if (!columnExists) {
                // Add 'audio_path' column if it doesn't exist
                await db.execAsync(`ALTER TABLE words ADD COLUMN audio_path TEXT;`);
                console.log("Added 'audio_path' column to 'words' table.");
            } else {
                console.log("'words' table and 'audio_path' column already exist.");
            }
        }
    } catch (error) {
        console.error("Error ensuring 'words' table schema:", error);
    }
    // Add other table creations or alterations here if needed
};

// Helper to run SQL commands directly, might be used by seedDatabase or migrations
export const runSql = async (sql: string, params: any[] = []) => {
    const database = await getDatabase();
    if (!database) {
        console.error('Database not available for SQL execution.');
        return null;
    }
    try {
        return await database.execAsync(sql, params);
    } catch (error) {
        console.error('Error executing SQL:', sql, error);
        throw error;
    }
};
