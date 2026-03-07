-- src/db/schema.sql

PRAGMA foreign_keys = ON; -- Ensure foreign key constraints are enforced

CREATE TABLE words (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    english_word TEXT NOT NULL UNIQUE,
    english_meaning TEXT NOT NULL,
    audio_path TEXT, -- Added based on database.ts inspection
    difficulty_level INTEGER NOT NULL DEFAULT 1 -- New column for difficulty tier
);

CREATE TABLE translations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    word_id INTEGER NOT NULL,
    language_code TEXT NOT NULL, -- 'kn' for Kannada, 'hi' for Hindi
    translation_text TEXT NOT NULL,
    FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE
);

-- New table for user favorites
CREATE TABLE user_favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    word_id INTEGER NOT NULL,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP, -- Timestamp for sorting
    FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE -- If a word is deleted, remove its favorite entry
);
