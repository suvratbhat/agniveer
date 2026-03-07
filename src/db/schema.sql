-- Main table for words
CREATE TABLE IF NOT EXISTS words (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    word TEXT NOT NULL UNIQUE,
    meaning TEXT NOT NULL
);

-- FTS5 virtual table for full-text search
-- We will index 'word' and 'meaning' columns.
-- The content='words' clause links this virtual table to the 'words' table.
-- 'tokenize="porter"' uses the Porter stemming algorithm for English.
CREATE VIRTUAL TABLE IF NOT EXISTS words_fts USING fts5(
    word,
    meaning,
    content='words',
    tokenize="porter"
);

-- Trigger to keep the FTS table in sync with the words table
-- When a row is inserted into 'words', insert it into 'words_fts'
-- Using INSERT OR IGNORE to handle cases where rowid might already exist (e.g., during schema re-creation)
INSERT OR IGNORE INTO words_fts (rowid, word, meaning)
SELECT id, word, meaning FROM words;

-- Trigger to update words_fts when words table is updated
CREATE TRIGGER IF NOT EXISTS words_ai AFTER INSERT ON words BEGIN
    INSERT INTO words_fts (rowid, word, meaning) VALUES (new.id, new.word, new.meaning);
END;

-- Trigger to update words_fts when words table is updated
CREATE TRIGGER IF NOT EXISTS words_au AFTER UPDATE ON words BEGIN
    UPDATE words_fts SET word = new.word, meaning = new.meaning WHERE rowid = new.id;
END;

-- Trigger to update words_fts when words table is deleted
CREATE TRIGGER IF NOT EXISTS words_ad AFTER DELETE ON words BEGIN
    DELETE FROM words_fts WHERE rowid = old.id;
END;

-- Table for example sentences associated with words
CREATE TABLE IF NOT EXISTS examples (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    word_id INTEGER NOT NULL,
    sentence TEXT NOT NULL,
    highlight_word TEXT, -- The specific word in the sentence to highlight
    FOREIGN KEY (word_id) REFERENCES words (id) ON DELETE CASCADE
);
