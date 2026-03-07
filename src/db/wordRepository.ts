// src/db/wordRepository.ts

import * as SQLite from 'expo-sqlite';
import { getDatabase, closeDatabase } from './database'; // Import initialization and closing
import { Platform } from 'react-native'; // To check platform for FTS support
// If we were to dynamically load the asset DB, we'd need:
// import { Asset } from 'expo-asset';

// Define the structure of a word object
export interface Word {
  id: number;
  word: string;
  meaning: string;
}

// Define the structure of an example sentence object
export interface Example {
  id: number;
  word_id: number;
  sentence: string;
  highlight_word?: string; // The specific word in the sentence to highlight, optional
}

// Determine if FTS5 is supported. Most modern SQLite versions on mobile support it.
// For web, it's not directly supported in this way.
const HAS_FTS5 = Platform.OS !== 'web';

export class WordRepository {
  private db: SQLite.WebSQLDatabase | null = null;

  constructor() {
    // The repository doesn't initialize the DB directly; it uses getDatabase()
    // which handles initialization and ensures the database is ready.
  }

  /**
   * Initializes the repository by obtaining the database instance.
   * Ensures the database connection is established and ready for operations.
   * @returns A promise that resolves with the SQLiteDatabase instance.
   */
  private async init(): Promise<SQLite.WebSQLDatabase> {
    if (this.db) {
      return this.db;
    }
    try {
      this.db = await getDatabase();
      if (!HAS_FTS5) {
        console.warn('FTS5 is not fully supported on this platform. Search functionality may be limited or disabled.');
        // In a real app, you might disable search or implement a fallback here.
      }
      return this.db;
    } catch (error) {
      console.error('Failed to initialize WordRepository:', error);
      throw error; // Re-throw to indicate failure
    }
  }

  /**
   * Searches for words matching a query string using full-text search (FTS5).
   * Results are ranked by relevance.
   * @param query The search term.
   * @returns A promise that resolves with an array of matching words, limited to 20 results.
   */
  async search(query: string): Promise<Word[]> {
    const currentDb = await this.init();
    if (!HAS_FTS5) {
      console.warn('Search function is disabled because FTS5 is not available.');
      return [];
    }

    // Sanitize the query: convert to lowercase and remove common punctuation that might interfere with FTS.
    // This is a basic sanitization; more complex scenarios might require a more sophisticated approach.
    const sanitizedQuery = query.trim().toLowerCase().replace(/[^a-z0-9\s]/g, '');

    if (!sanitizedQuery) {
      return []; // Return empty array if query is empty or invalid after sanitization
    }

    try {
      // Construct the SQL query for FTS5.
      // 'MATCH ?' is the FTS5 operator for full-text searching.
      // 'bm25(words_fts)' provides relevance scoring.
      // LIMIT 20 is added for performance and to cap results.
      const sql = `
        SELECT id, word, meaning
        FROM words_fts
        WHERE words_fts MATCH ?
        ORDER BY bm25(words_fts) DESC
        LIMIT 20;
      `;

      // Execute the query. 'executeSqlAsync' is typical for expo-sqlite.
      const result = await currentDb.executeSqlAsync(sql, [sanitizedQuery]);

      // Process the results. The result is an array of result sets; we expect one.
      if (result.length === 0 || result[0].rows.length === 0) {
        return []; // No results found
      }

      const words: Word[] = [];
      const rows = result[0].rows;
      for (let i = 0; i < rows.length; i++) {
        const row = rows.item(i); // Use .item(i) to get row data
        words.push({
          id: row.id,
          word: row.word,
          meaning: row.meaning,
        });
      }
      return words;

    } catch (error) {
      console.error('Error searching words:', error);
      return []; // Return empty array on error
    }
  }

  /**
   * Retrieves a specific word by its unique ID from the 'words' table.
   * This is used for displaying detailed information when a word is selected.
   * @param id The ID of the word to retrieve.
   * @returns A promise that resolves with the word object, or null if not found or an error occurs.
   */
  async getById(id: number): Promise<Word | null> {
    const currentDb = await this.init();

    const sql = `
      SELECT id, word, meaning
      FROM words
      WHERE id = ?;
    `;

    try {
      const result = await currentDb.executeSqlAsync(sql, [id]);

      if (result.length === 0 || result[0].rows.length === 0) {
        return null; // Word not found
      }

      const row = result[0].rows.item(0); // Get the first row
      return {
        id: row.id,
        word: row.word,
        meaning: row.meaning,
      };

    } catch (error) {
      console.error(`Error getting word by ID ${id}:`, error);
      return null; // Return null on error
    }
  }

  /**
   * Retrieves a specific word by its unique ID, along with its associated example sentences.
   * @param wordId The ID of the word to retrieve.
   * @returns A promise that resolves with an object containing the word and its examples,
   *          or null if the word is not found or an error occurs.
   */
  async getWordWithExamples(wordId: number): Promise<{ word: Word; examples: Example[] } | null> {
    const currentDb = await this.init();

    // First, get the word details
    const word = await this.getById(wordId);

    if (!word) {
      return null; // Word not found
    }

    // Then, get the examples for this word
    const examplesSql = `
      SELECT id, word_id, sentence, highlight_word
      FROM examples
      WHERE word_id = ?;
    `;

    try {
      const result = await currentDb.executeSqlAsync(examplesSql, [wordId]);

      const examples: Example[] = [];
      if (result.length > 0 && result[0].rows.length > 0) {
        const rows = result[0].rows;
        for (let i = 0; i < rows.length; i++) {
          const row = rows.item(i);
          examples.push({
            id: row.id,
            word_id: row.word_id,
            sentence: row.sentence,
            highlight_word: row.highlight_word || undefined, // Ensure undefined if null/empty
          });
        }
      }

      return {
        word,
        examples,
      };

    } catch (error) {
      console.error(`Error getting examples for word ID ${wordId}:`, error);
      // Even if examples fail, we might still want to return the word if it exists.
      // However, for this feature, examples are crucial. So, return null on error.
      return null;
    }
  }

  /**
   * Closes the database connection by nullifying the reference.
   * This method delegates to the global closeDatabase function.
   */
  async close(): Promise<void> {
    await closeDatabase(); // Use the exported closeDatabase from database.ts
    this.db = null; // Clear the instance's reference
  }
}

// Export a singleton instance of the repository for easy access throughout the app.
// This ensures that only one instance manages the database connection.
export const wordRepository = new WordRepository();
