// src/db/favoritesRepository.ts

import * as SQLite from 'expo-sqlite';
import { getDatabase, runSql } from './database';
import { Word } from './wordRepository'; // Import Word interface for structure

// Define a type that includes word details for favorites
export interface FavoriteWord extends Word {
    added_at: string; // Timestamp string from SQLite
}

/**
 * Adds a word to the user's favorites.
 * @param wordId The ID of the word to favorite.
 * @param timestamp The date and time the word was favorited. Defaults to current timestamp.
 * @returns Promise<boolean> indicating success.
 */
export const addFavorite = async (wordId: number, timestamp: Date = new Date()): Promise<boolean> => {
    const db = await getDatabase();
    if (!db) {
        console.error('Database not available for adding favorite.');
        return false;
    }
    try {
        // Use INSERT OR IGNORE to prevent duplicate entries if the word is already favorited
        // Note: If you want to update the timestamp on re-favorite, use INSERT OR REPLACE
        // For now, assuming we just add it and don't worry about re-favoriting logic here.
        await db.runAsync(
            'INSERT OR IGNORE INTO user_favorites (word_id, added_at) VALUES (?, ?)',
            [wordId, timestamp.toISOString()] // Store timestamp as ISO string
        );
        console.log(`Word ID ${wordId} added to favorites.`);
        return true;
    } catch (error) {
        console.error(`Error adding favorite for word ID ${wordId}:`, error);
        return false;
    }
};

/**
 * Removes a word from the user's favorites.
 * @param wordId The ID of the word to unfavorite.
 * @returns Promise<boolean> indicating success.
 */
export const removeFavorite = async (wordId: number): Promise<boolean> => {
    const db = await getDatabase();
    if (!db) {
        console.error('Database not available for removing favorite.');
        return false;
    }
    try {
        const result = await db.runAsync('DELETE FROM user_favorites WHERE word_id = ?', [wordId]);
        console.log(`Word ID ${wordId} removed from favorites. Changes: ${result.changes}`);
        return result.changes > 0;
    } catch (error) {
        console.error(`Error removing favorite for word ID ${wordId}:`, error);
        return false;
    }
};

/**
 * Retrieves all favorited words, joined with their details, sorted by most recently added.
 * @returns Promise<FavoriteWord[]> an array of favorite words.
 */
export const getFavorites = async (): Promise<FavoriteWord[]> => {
    const db = await getDatabase();
    if (!db) {
        console.error('Database not available for fetching favorites.');
        return [];
    }
    try {
        // Join user_favorites with words table to get all word details.
        // Order by added_at descending to show most recent first.
        const results = await db.getAllAsync<FavoriteWord>(`
            SELECT
                wf.id as favorite_id, -- Rename to avoid conflict if word has an id
                w.*, -- Select all columns from words table
                uf.added_at
            FROM user_favorites uf
            JOIN words w ON uf.word_id = w.id
            ORDER BY uf.added_at DESC
        `);
        console.log(`Fetched ${results.length} favorites.`);
        // The results from SQLite might have slightly different keys than the Word interface
        // We need to map them to ensure correctness, especially 'id' for the word itself.
        return results.map(fav => ({
            id: fav.id, // This is the word ID from the 'w.*' selection
            english_word: fav.english_word,
            english_meaning: fav.english_meaning,
            audio_path: fav.audio_path,
            added_at: fav.added_at,
        }));
    } catch (error) {
        console.error('Error fetching favorites:', error);
        return [];
    }
};

/**
 * Checks if a specific word is currently favorited.
 * @param wordId The ID of the word to check.
 * @returns Promise<boolean> true if the word is favorited, false otherwise.
 */
export const isFavorite = async (wordId: number): Promise<boolean> => {
    const db = await getDatabase();
    if (!db) {
        console.error('Database not available for checking favorite status.');
        return false;
    }
    try {
        const result = await db.getFirstAsync('SELECT 1 FROM user_favorites WHERE word_id = ?', [wordId]);
        return !!result; // If a row is found, result is truthy, otherwise falsy
    } catch (error) {
        console.error(`Error checking favorite status for word ID ${wordId}:`, error);
        return false;
    }
};

// --- Mock functions for testing ---
// These would typically be in a separate test file, but useful for illustration.
// In a real scenario, you'd use mocking libraries for unit tests.
/*
export const _clearAllFavorites = async () => {
    const db = await getDatabase();
    if (!db) return;
    await db.execAsync('DELETE FROM user_favorites');
    console.log('All favorites cleared for testing.');
};

export const _addMockFavorite = async (wordId: number, addedAt: Date) => {
    const db = await getDatabase();
    if (!db) return;
    await db.execAsync('INSERT INTO user_favorites (word_id, added_at) VALUES (?, ?)', [wordId, addedAt.toISOString()]);
};
*/
