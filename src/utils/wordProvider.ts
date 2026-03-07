
// src/utils/wordProvider.ts

// Placeholder list of words. In a real app, this would come from a database or API.
const practiceWords = [
  "apple",
  "banana",
  "cat",
  "dog",
  "elephant",
  "flower",
  "grape",
  "house",
  "ice cream",
  "jacket",
  "kite",
  "lion",
  "monkey",
  "nest",
  "orange",
  "pencil",
  "queen",
  "rabbit",
  "sun",
  "tree",
  "umbrella",
  "violin",
  "watch",
  "xylophone",
  "yacht",
  "zebra",
];

/**
 * Gets a random word from the predefined list.
 * @returns {string} A random word for practice.
 */
export const getRandomWord = (): string => {
  const randomIndex = Math.floor(Math.random() * practiceWords.length);
  return practiceWords[randomIndex];
};

// If there were more complex logic or data access, we might have:
// import { getWordsFromDatabase } from '../db/database'; // Example import
// export const getRandomWord = async (): Promise<string> => {
//   const words = await getWordsFromDatabase(); // Or similar logic
//   const randomIndex = Math.floor(Math.random() * words.length);
//   return words[randomIndex];
// };
