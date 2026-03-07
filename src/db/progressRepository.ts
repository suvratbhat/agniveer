import { Database } from 'sqlite3';
import { Word } from './wordRepository'; // Assuming Word type is exportable or similar

// Define the structure for spelling quiz progress
export interface SpellingQuizProgress {
    id?: number;
    word_id: number;
    quiz_type: 'spelling'; // To distinguish from other potential quizzes
    attempts: number; // Number of times the user attempted to spell this word
    correctArrangements: number; // Number of times the user spelled it correctly
    lastAttemptAt: string; // ISO 8601 format timestamp
}

// Helper to get database instance (assuming database.ts exports this)
// In a real app, this would be imported from database.ts
declare function getDB(): Database;

/**
 * Adds or updates the spelling quiz progress for a given word.
 * If a record for the word_id and quiz_type 'spelling' exists, it will be updated.
 * Otherwise, a new record will be created.
 * @param wordId The ID of the word.
 * @param isCorrect Whether the user spelled the word correctly in this attempt.
 * @returns Promise resolving to the updated or newly created progress record.
 */
export async function addOrUpdateSpellingProgress(wordId: number, isCorrect: boolean): Promise<SpellingQuizProgress> {
    const db = getDB(); // Assume this returns a SQLite Database object
    const now = new Date().toISOString();

    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.get(`SELECT * FROM spelling_progress WHERE word_id = ?`, [wordId], (err, row: SpellingQuizProgress | undefined) => {
                if (err) {
                    return reject(err);
                }

                let newAttempts = 1;
                let newCorrectArrangements = isCorrect ? 1 : 0;

                if (row) {
                    newAttempts = row.attempts + 1;
                    newCorrectArrangements = row.correctArrangements + (isCorrect ? 1 : 0);
                }

                const query = row
                    ? `UPDATE spelling_progress SET attempts = ?, correctArrangements = ?, lastAttemptAt = ? WHERE word_id = ?`
                    : `INSERT INTO spelling_progress (word_id, quiz_type, attempts, correctArrangements, lastAttemptAt) VALUES (?, ?, ?, ?, ?)`;

                const params = row
                    ? [newAttempts, newCorrectArrangements, now, wordId]
                    : [wordId, 'spelling', newAttempts, newCorrectArrangements, now];

                db.run(query, params, function (updateErr) {
                    if (updateErr) {
                        return reject(updateErr);
                    }

                    // After insert/update, fetch the latest record to return
                    db.get(`SELECT * FROM spelling_progress WHERE word_id = ?`, [wordId], (fetchErr, latestRow: SpellingQuizProgress | undefined) => {
                        if (fetchErr || !latestRow) {
                            return reject(fetchErr || new Error('Failed to fetch updated progress'));
                        }
                        resolve(latestRow);
                    });
                });
            });
        });
    });
}

/**
 * Retrieves the spelling quiz progress for a specific word.
 * @param wordId The ID of the word.
 * @returns Promise resolving to the progress record, or undefined if no progress exists for the word.
 */
export async function getSpellingProgressForWord(wordId: number): Promise<SpellingQuizProgress | undefined> {
    const db = getDB();
    return new Promise((resolve, reject) => {
        db.get(`SELECT * FROM spelling_progress WHERE word_id = ?`, [wordId], (err, row: SpellingQuizProgress | undefined) => {
            if (err) {
                return reject(err);
            }
            resolve(row);
        });
    });
}

/**
 * Retrieves all spelling quiz progress records.
 * Useful for displaying an overview or for specific game mechanics.
 * @returns Promise resolving to an array of all progress records.
 */
export async function getAllSpellingProgress(): Promise<SpellingQuizProgress[]> {
    const db = getDB();
    return new Promise((resolve, reject) => {
        db.all(`SELECT * FROM spelling_progress`, [], (err, rows: SpellingQuizProgress[]) => {
            if (err) {
                return reject(err);
            }
            resolve(rows);
        });
    });
}

/**
 * Initializes the spelling_progress table if it doesn't exist.
 * This should be called when the database is first set up or migrated.
 */
export async function initializeSpellingProgressTable(): Promise<void> {
    const db = getDB();
    return new Promise((resolve, reject) => {
        // Create the table if it does not exist
        // Note: The schema.sql provided earlier does not contain 'spelling_progress'.
        // We are adding it here as per the requirements.
        db.run(`CREATE TABLE IF NOT EXISTS spelling_progress (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            word_id INTEGER NOT NULL,
            quiz_type TEXT NOT NULL, -- 'spelling'
            attempts INTEGER DEFAULT 0,
            correctArrangements INTEGER DEFAULT 0,
            lastAttemptAt TEXT,
            FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE
        )`, (err) => {
            if (err) {
                return reject(err);
            }
            resolve();
        });
    });
}
