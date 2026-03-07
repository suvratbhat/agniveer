// src/db/wordRepository.ts
import * as SQLite from 'expo-sqlite';
import { getDatabase } from './database';

export interface Word {
    id: number;
    english_word: string;
    english_meaning: string;
}

export const getWordById = async (id: number): Promise<Word | null> => {
    const db = await getDatabase();
    if (!db) {
        console.error('Database not available.');
        return null;
    }
    try {
        const result = await db.getFirstAsync('SELECT * FROM words WHERE id = ?', [id]);
        if (result) {
            return {
                id: result.id,
                english_word: result.english_word,
                english_meaning: result.english_meaning,
            };
        }
        return null;
    } catch (error) {
        console.error('Error fetching word by ID:', error);
        return null;
    }
};

// Add other word-related repository functions here if needed
