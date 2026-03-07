// src/db/translationRepository.ts
import * as SQLite from 'expo-sqlite';
import { getDatabase } from './database';

export interface Translation {
    id: number;
    word_id: number;
    language_code: string;
    translation_text: string;
}

export const addTranslation = async (wordId: number, languageCode: string, translationText: string): Promise<void> => {
    const db = await getDatabase();
    if (!db) {
        console.error('Database not available.');
        return;
    }
    try {
        await db.execAsync(
            'INSERT INTO translations (word_id, language_code, translation_text) VALUES (?, ?, ?)',
            [wordId, languageCode, translationText]
        );
    } catch (error) {
        console.error('Error adding translation:', error);
        throw error; // Re-throw to be caught by tests or calling functions
    }
};

export const getTranslationsByWordId = async (wordId: number): Promise<Translation[]> => {
    const db = await getDatabase();
    if (!db) {
        console.error('Database not available.');
        return [];
    }
    try {
        const result = await db.getAsync('SELECT * FROM translations WHERE word_id = ?', [wordId]);
        return result?.rows?._array || [];
    } catch (error) {
        console.error('Error fetching translations by word ID:', error);
        return [];
    }
};

export const getTranslationForWord = async (wordId: number, languageCode: string): Promise<Translation | null> => {
    const db = await getDatabase();
    if (!db) {
        console.error('Database not available.');
        return null;
    }
    try {
        // Use getFirstAsync for a single result
        const result = await db.getFirstAsync('SELECT * FROM translations WHERE word_id = ? AND language_code = ?', [wordId, languageCode]);
        if (result) {
            return {
                id: result.id,
                word_id: result.word_id,
                language_code: result.language_code,
                translation_text: result.translation_text,
            };
        }
        return null;
    } catch (error) {
        console.error(`Error fetching translation for word ID ${wordId} and language ${languageCode}:`, error);
        return null;
    }
};
