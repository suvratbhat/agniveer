// src/notifications/scheduleWordOfDay.ts
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { getWordById, getWordByIndex, getTotalWords, Word } from '../db/wordRepository'; // Assume these functions exist in wordRepository

export const WORD_OF_DAY_NOTIFICATION_TASK_NAME = 'wordOfDayNotificationTask';

// Request notification permissions
export async function requestNotificationPermissions() {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
        alert('Failed to get push token for push notification!');
        return false;
    }
    return true;
}

// Function to select the word of the day based on the current date
async function getWordForDay(): Promise<Word | null> {
    try {
        const totalWords = await getTotalWords(); // Assume this function exists in wordRepository
        if (!totalWords || totalWords === 0) {
            console.warn('No words found in the database.');
            return null;
        }

        const now = new Date();
        const startOfYear = new Date(now.getFullYear(), 0, 0);
        const diff = now.getTime() - startOfYear.getTime();
        const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));

        // Use dayOfYear as a deterministic seed, modulo totalWords
        const wordIndex = dayOfYear % totalWords;

        // Get the word at that index. We need a function like getWordByIndex.
        // For simplicity, we'll assume the database has an ordered list of words
        // and getWordByIndex fetches the word at that specific index.
        const word = await getWordByIndex(wordIndex); // Assume this function exists
        return word;
    } catch (error) {
        console.error('Error getting word for the day:', error);
        return null;
    }
}

// Function to schedule the daily notification
export async function scheduleWordOfDayNotification(): Promise<void> {
    const word = await getWordForDay();

    if (!word) {
        console.warn('Could not determine word of the day. Notification not scheduled.');
        return;
    }

    // Schedule the notification for 8:00 AM daily
    await Notifications.scheduleNotificationAsync({
        content: {
            title: 'Word of the Day! 📖',
            // Truncate meaning for the notification body
            body: `Today's word is: "${word.english_word}" - ${word.english_meaning?.substring(0, 50) || 'Learn something new!'}`,
            data: { wordId: word.id }, // Pass the word ID for deep linking
            sound: 'default', // Use default sound
        },
        trigger: {
            hour: 8,
            minute: 0,
            repeats: 'day',
            // seconds: 0, // uncomment if precise timing is crucial
        },
    });

    console.log(`Scheduled daily notification for word ID: ${word.id}`);
}

// This function will be called by the background task manager
export async function triggerWordOfDayNotificationTask() {
    console.log('Word of Day Notification Task triggered.');
    await scheduleWordOfDayNotification();
}

// --- Notes for implementation in src/db/wordRepository.ts ---
/*
You will need to add these functions to src/db/wordRepository.ts:

export const getTotalWords = async (): Promise<number> => {
    const db = await getDatabase(); // Assume getDatabase() is exported from database.ts
    if (!db) return 0;
    try {
        const result = await db.getFirstAsync('SELECT COUNT(id) as count FROM words');
        return result?.count || 0;
    } catch (error) {
        console.error('Error getting total word count:', error);
        return 0;
    }
};

export const getWordByIndex = async (index: number): Promise<Word | null> => {
    const db = await getDatabase();
    if (!db) return null;
    try {
        // Assumes words are ordered by ID, which is common for auto-incrementing primary keys.
        // If order is not guaranteed, you might need ORDER BY a specific column.
        const result = await db.getFirstAsync('SELECT id, english_word, english_meaning, audio_path FROM words ORDER BY id LIMIT 1 OFFSET ?', [index]);
        if (result) {
            return {
                id: result.id,
                english_word: result.english_word,
                english_meaning: result.english_meaning,
                audio_path: result.audio_path,
            };
        }
        return null;
    } catch (error) {
        console.error('Error fetching word by index:', error);
        return null;
    }
};
*/