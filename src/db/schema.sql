-- src/db/schema.sql

CREATE TABLE words (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    english_word TEXT NOT NULL UNIQUE,
    english_meaning TEXT NOT NULL
);

CREATE TABLE translations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    word_id INTEGER NOT NULL,
    language_code TEXT NOT NULL, -- 'kn' for Kannada, 'hi' for Hindi
    translation_text TEXT NOT NULL,
    FOREIGN KEY (word_id) REFERENCES words(id) ON DELETE CASCADE
);
