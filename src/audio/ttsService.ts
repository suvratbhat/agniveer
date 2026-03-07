// src/audio/ttsService.ts
import * as Speech from 'expo-speech';

/**
 * Initializes the speech engine.
 * This is often a no-op for expo-speech as it's ready by default,
 * but included for potential future needs or consistency.
 */
export const initializeSpeech = async (): Promise<void> => {
  // expo-speech generally doesn't require explicit initialization like this.
  // The underlying OS handles TTS engines.
  // console.log('TTS: Speech engine ready.');
};

/**
 * Speaks the given text aloud using the device's TTS engine.
 * @param text The text to speak.
 * @param locale The language locale code (e.g., "kn-IN", "hi-IN").
 * @throws Error if speech fails.
 */
export const speak = async (text: string, locale: string): Promise<void> => {
  if (!text) {
    console.warn('TTS: No text provided to speak.');
    return;
  }

  const supportedLocales = ['kn-IN', 'hi-IN']; // Kannada and Hindi
  if (!supportedLocales.includes(locale)) {
    console.warn(`TTS: Locale ${locale} not supported for text-to-speech. Supported locales are: ${supportedLocales.join(', ')}`);
    return;
  }

  try {
    await Speech.speak(text, {
      language: locale,
      // Optional: Adjust rate and pitch if needed for better pronunciation
      // rate: 0.8,
      // pitch: 1.0,
    });
    // console.log(`TTS: Speaking "${text}" in ${locale}`);
  } catch (error) {
    console.error(`TTS: Error speaking text "${text}" in ${locale}:`, error);
    throw error; // Re-throw to allow higher-level error handling
  }
};

/**
 * Cancels any ongoing speech synthesis.
 * @throws Error if cancellation fails.
 */
export const cancelSpeech = async (): Promise<void> => {
  try {
    await Speech.stop();
    // console.log('TTS: Speech cancelled.');
  } catch (error) {
    console.error('TTS: Error cancelling speech:', error);
    throw error;
  }
};
