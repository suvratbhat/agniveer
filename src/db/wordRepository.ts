// src/db/wordRepository.ts
import * as SQLite from 'expo-sqlite';
import { getDatabase, runSql } from './database'; // Assuming runSql is exported

export interface Word {
    id: number;
    english_word: string;
    english_meaning: string | null; // Allow null for meaning
    audio_path: string | null; // Add audio_path
}

// This function is now integrated into createTables in database.ts
// export const addAudioPathColumnToWords = async (): Promise<void> => { ... }


export const getWordById = async (id: number): Promise<Word | null> => {
    const db = await getDatabase();
    if (!db) {
        console.error('Database not available.');
        return null;
    }
    try {
        // Select the new audio_path column
        const result = await db.getFirstAsync('SELECT id, english_word, english_meaning, audio_path FROM words WHERE id = ?', [id]);
        if (result) {
            return {
                id: result.id,
                english_word: result.english_word,
                english_meaning: result.english_meaning,
                audio_path: result.audio_path, // Retrieve audio_path
            };
        }
        return null;
    } catch (error) {
        console.error('Error fetching word by ID:', error);
        return null;
    }
};

// It's crucial that the seedDatabase.ts script or an equivalent process
// populates the audio_path for the words. For example:
/*
// In scripts/seedDatabase.ts or similar:
import { getDatabase, runSql } from '../src/db/database';

async function seedAudioPaths() {
    await getDatabase(); // Ensure DB is initialized
    // Example: Assuming word IDs 1 and 2 have corresponding audio files
    await runSql('UPDATE words SET audio_path = ? WHERE id = ?', ['assets/audio/1.mp3', 1]);
    await runSql('UPDATE words SET audio_path = ? WHERE id = ?', ['assets/audio/2.mp3', 2]);
    console.log('Audio paths seeded.');
}
*/
