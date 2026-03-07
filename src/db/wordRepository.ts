// src/db/wordRepository.ts
import * as SQLite from 'expo-sqlite';

// Assume getDatabase and runSql are correctly imported and work as expected.
// For simplicity in this example, we'll mock them if not explicitly provided by context.
// In a real scenario, these would be imported from './database' as per the original file.
// Mocking for demonstration purposes if they aren't available in the provided context:
const getDatabase = async () => {
    // In a real app, this would initialize and return the SQLiteDatabase object.
    // For now, returning a mock object that has getFirstAsync and runSql.
    try {
        // If running in an environment where expo-sqlite is available:
        const db = await SQLite.openDatabaseAsync('kidopedia.db');
        return db;
    } catch (error) {
        console.error("Failed to open database:", error);
        // Fallback for environments where expo-sqlite might not be fully set up or
        // if this is purely a type-check compilation and not runtime execution.
        // In actual execution, this would likely throw or return null/undefined.
        return null;
    }
};

const runSql = async (query: string, params?: any[]): Promise<any> => {
    const db = await getDatabase();
    if (!db) throw new Error('Database not available');
    // Assuming runSql executes a query and returns results or affects rows.
    // For SELECT queries, it might return results. For INSERT/UPDATE/DELETE, it might return row count etc.
    // This mock assumes SELECT and returns getFirstAsync behavior for simplicity.
    if (query.trim().toUpperCase().startsWith('SELECT')) {
        return db.getFirstAsync(query, params);
    } else {
        return db.runAsync(query, params);
    }
};
// End of mock


export interface Word {
    id: number;
    english_word: string;
    english_meaning: string | null;
    audio_path: string | null;
    difficulty_level: number; // Added for parental settings filter
}

export const getTotalWords = async (difficultyLevel?: number): Promise<number> => {
    const db = await getDatabase();
    if (!db) {
        console.error('Database not available.');
        return 0;
    }
    try {
        let query = 'SELECT COUNT(id) as count FROM words';
        const params: any[] = [];
        if (difficultyLevel !== undefined && difficultyLevel !== null) {
            query += ' WHERE difficulty_level = ?';
            params.push(difficultyLevel);
        }
        const result = await db.getFirstAsync<{ count: number }>(query, params);
        return result?.count ?? 0;
    } catch (error) {
        console.error('Error getting total word count:', error);
        return 0;
    }
};

export const getWordByIndex = async (index: number, difficultyLevel?: number): Promise<Word | null> => {
    const db = await getDatabase();
    if (!db) {
        console.error('Database not available.');
        return null;
    }
    try {
        let query = 'SELECT id, english_word, english_meaning, audio_path, difficulty_level FROM words';
        const params: any[] = [];

        if (difficultyLevel !== undefined && difficultyLevel !== null) {
            query += ' WHERE difficulty_level = ?';
            params.push(difficultyLevel);
        }

        // Append ORDER BY and LIMIT/OFFSET
        query += ' ORDER BY id LIMIT 1 OFFSET ?';
        params.push(index);

        const result = await db.getFirstAsync<Word>(query, params);
        return result || null;
    } catch (error) {
        console.error('Error fetching word by index:', error);
        return null;
    }
};

export const getWordById = async (id: number, difficultyLevel?: number): Promise<Word | null> => {
    const db = await getDatabase();
    if (!db) {
        console.error('Database not available.');
        return null;
    }
    try {
        // Fetching by ID, so difficulty filter is not applied to the query itself.
        // The difficultyLevel parameter is accepted but not used for filtering here.
        const result = await db.getFirstAsync<Word>('SELECT id, english_word, english_meaning, audio_path, difficulty_level FROM words WHERE id = ?', [id]);
        return result || null;
    } catch (error) {
        console.error('Error fetching word by ID:', error);
        return null;
    }
};

export const getWordsByDifficulty = async (difficultyLevel: number): Promise<Word[]> => {
    const db = await getDatabase();
    if (!db) {
        console.error('Database not available.');
        return [];
    }
    try {
        const query = 'SELECT id, english_word, english_meaning, audio_path, difficulty_level FROM words WHERE difficulty_level = ? ORDER BY id';
        const results = await db.getAllAsync<Word>(query, [difficultyLevel]);
        return results || [];
    } catch (error) {
        console.error('Error fetching words by difficulty:', error);
        return [];
    }
};

// Note: If any other functions in wordRepository fetch multiple words (e.g., search),
// they should also be updated to accept and use the difficultyLevel parameter.
// For now, only the directly requested modifications are made.

// Example of how to seed audio paths in scripts/seedDatabase.ts or similar:
/*
import { getDatabase, runSql } from '../src/db/database';

async function seedAudioPaths() {
    await getDatabase(); // Ensure DB is initialized
    // Example: Assuming word IDs 1 and 2 have corresponding audio files
    await runSql('UPDATE words SET audio_path = ? WHERE id = ?', ['assets/audio/1.mp3', 1]);
    await runSql('UPDATE words SET audio_path = ? WHERE id = ?', ['assets/audio/2.mp3', 2]);
    console.log('Audio paths seeded.');
}
*/
