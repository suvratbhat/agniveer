Month 1: Core Dictionary Foundation

1.1 Offline Word Database & Search
What: Lets kids instantly search for English words and see their meanings without any internet connection.
AI Approach: AI agent scaffolds a bundled SQLite database using expo-sqlite with a pre-seeded word list, building full-text search indexes and a typed repository layer in TypeScript.
How it works:
  - App ships with a pre-built SQLite database file containing 10,000+ kid-friendly English words with meanings
  - Search input triggers debounced FTS5 full-text queries returning ranked results in under 50ms
  - Results display in a large-font card list optimized for small fingers with tap-to-open detail view
Files: New src/db/database.ts, New src/db/wordRepository.ts, New src/db/schema.sql, New assets/kidopedia.db
Cost: $0
Impact: HIGH - The entire app depends on this foundation; every other feature builds on this data layer

1.2 Word Detail Screen with Examples
What: Shows kids the full meaning of a word along with simple example sentences so they understand how to use it in real life.
AI Approach: AI agent generates a React Native screen using expo-router with animated entry transitions, rendering structured word data from the SQLite repository with age-appropriate typography scaling.
How it works:
  - Word detail screen renders meaning in plain, simple English with a reading level suited for ages 2–12
  - Two to three curated example sentences display beneath the meaning with the target word highlighted in a distinct color
  - Font size auto-scales based on word length and screen size using React Native's PixelRatio API
Files: New src/screens/WordDetailScreen.tsx, New src/components/ExampleCard.tsx, New src/components/WordHeader.tsx, update src/db/wordRepository.ts
Cost: $0
Impact: HIGH - Example sentences are the primary learning mechanism that transforms lookup into comprehension

1.3 Kannada & Hindi Translation Display
What: Shows the Kannada and Hindi translation of each word alongside the English meaning so kids can connect new words to their mother tongue.
AI Approach: AI agent extends the SQLite schema with a translations table and builds a tabbed UI component in React Native using a custom tab switcher, storing all translations offline in the bundled database.
How it works:
  - Word detail screen includes a language toggle tab bar with EN / KN / HI options rendered as icon-labeled buttons
  - Selecting a language tab instantly swaps the displayed meaning and examples from the local database with no network call
  - Kannada and Hindi text render using bundled NotoSans font variants loaded via expo-font to ensure correct script display
Files: New src/components/LanguageTab.tsx, New src/db/translationRepository.ts, update src/db/schema.sql, update assets/kidopedia.db, update src/screens/WordDetailScreen.tsx
Cost: $0
Impact: MEDIUM - Bilingual support dramatically increases accessibility for kids whose home language is Kannada or Hindi

1.4 Kid-Friendly Home Screen & Navigation
What: Gives kids a colorful, icon-driven home screen with a big search bar so the app feels inviting and easy to navigate independently.
AI Approach: AI agent builds a React Native home screen with expo-router tab navigation, applying a custom theme provider using React Context and designing large touch targets per WCAG 2.5.5 guidelines for young users.
How it works:
  - Home screen features an oversized animated search bar with a blinking cursor and illustrated character mascot to draw kids in
  - Bottom tab navigator uses large icons with labels for Search, Learn, and Favorites sections
  - Tap on any letter of an illustrated A–Z alphabet grid jumps to browsable word list filtered by that letter
Files: New src/screens/HomeScreen.tsx, New src/navigation/AppNavigator.tsx, New src/theme/theme.ts, New src/components/AlphabetGrid.tsx
Cost: $0
Impact: MEDIUM - First impression determines whether kids engage with the app or abandon it immediately

---

Month 2: Voice & Audio Experience

2.1 Offline Word Pronunciation Playback
What: Lets kids hear the correct pronunciation of any word by tapping a speaker button, with all audio available offline.
AI Approach: AI agent bundles pre-recorded MP3 pronunciation files referenced by word ID in the database and implements playback using expo-av, with a waveform animation via React Native Reanimated 2 to give visual feedback.
How it works:
  - Each word record in the database includes a reference to a bundled audio file path stored in assets/audio/
  - Tapping the speaker icon on the word detail screen triggers expo-av Audio.Sound.createAsync() and plays the clip immediately
  - A pulsing sound-wave animation plays during audio playback using Reanimated 2 shared values to indicate the word is being spoken
Files: New src/audio/pronunciationPlayer.ts, New src/components/PronunciationButton.tsx, update src/screens/WordDetailScreen.tsx, update assets/kidopedia.db
Cost: $0
Impact: HIGH - Hearing words spoken aloud is essential for early language acquisition and differentiates this app from text-only dictionaries

2.2 Pronunciation Practice with Mic Input
What: Lets kids speak a word into the mic and instantly find out if they said it correctly, guiding them toward the right pronunciation when they make a mistake.
AI Approach: AI agent integrates the Google Speech-to-Text REST API (online only) using axios with expo-speech for local TTS fallback, implementing a confidence-score comparison against the target word with fuzzy phoneme matching using the natural npm library.
How it works:
  - Practice screen displays the target word in large text with a large microphone button; tapping it requests mic permission via expo-av and begins recording
  - Recorded audio is sent as base64 to Google Speech-to-Text API which returns a transcript and confidence score
  - App compares the transcript phonetically to the target word; a correct match shows a celebration animation via Lottie, while a mismatch plays back the correct pronunciation and highlights the syllable that needs work
Files: New src/screens/PracticeScreen.tsx, New src/services/speechRecognitionService.ts, New src/components/MicButton.tsx, New src/components/FeedbackOverlay.tsx, update src/navigation/AppNavigator.tsx
Cost: $0
Impact: HIGH - Active pronunciation practice is the app's most unique and educationally impactful feature, turning passive lookup into interactive learning

2.3 Text-to-Speech Fallback for Translations
What: Reads out the Kannada or Hindi translation aloud when a kid taps the speaker icon on a translated meaning, using the device's built-in TTS engine so it works fully offline.
AI Approach: AI agent uses expo-speech with language locale codes (kn-IN, hi-IN) to trigger on-device TTS, building a unified audio service that routes between bundled MP3 for English and system TTS for regional languages.
How it works:
  - Language tab for Kannada and Hindi each show a speaker icon next to the translated meaning text
  - Tapping the icon calls expo-speech.speak() with the appropriate locale string and the translated text from the database
  - Audio service abstraction layer automatically selects bundled MP3 for English words and device TTS for regional language text through a single play() interface
Files: New src/audio/ttsService.ts, update src/audio/pronunciationPlayer.ts, update src/components/LanguageTab.tsx
Cost: $0
Impact: MEDIUM - Hearing regional language translations helps younger kids connect English words to concepts they already understand verbally

2.4 Word of the Day Notification
What: Teaches kids one new word every morning through a friendly push notification that opens directly to that word's detail screen.
AI Approach: AI agent implements daily local notifications using expo-notifications with a deterministic daily word selector seeded from the current date, scheduling the notification at app launch using a background task registered via expo-task-manager.
How it works:
  - On app launch, expo-task-manager registers a daily background task that picks a word using (dayOfYear % totalWords) as a seed index from the local database
  - expo-notifications schedules a local notification at 8:00 AM with the word and a teaser snippet of its meaning
  - Tapping the notification deep-links directly to the word detail screen via expo-router dynamic route /word/[id]
Files: New src/tasks/wordOfDayTask.ts, New src/notifications/scheduleWordOfDay.ts, update src/navigation/AppNavigator.tsx
Cost: $0
Impact: MEDIUM - Daily exposure builds vocabulary incrementally and creates a habit loop that brings kids back to the app every day

---

Month 3: Learning & Engagement

3.1 Favorites & Personal Word Collection
What: Lets kids save words they like into a personal collection so they can revisit and review their favorite discoveries anytime.
AI Approach: AI agent implements a favorites store using expo-sqlite with a user_favorites join table, exposing CRUD hooks via a custom useFavorites React hook, and persists state across sessions without any backend.
How it works:
  - A star icon on every word detail screen toggles the word in or out of the favorites table with an optimistic UI update
  - Favorites tab in the bottom navigator displays saved words as a scrollable card list sorted by most recently added
  - Long-pressing a favorite card shows a context menu with options to remove or share the word using expo-sharing
Files: New src/screens/FavoritesScreen.tsx, New src/hooks/useFavorites.ts, New src/db/favoritesRepository.ts, update src/db/schema.sql, update src/components/WordHeader.tsx
Cost: $0
Impact: HIGH - Personal collections give kids ownership over their learning and provide a curated review set for self-study

3.2 Spelling Quiz Mini-Game
What: Challenges kids to spell a word correctly by arranging shuffled letter tiles, turning vocabulary practice into a fun game.
AI Approach: AI agent builds a drag-and-drop letter tile game using React Native Gesture Handler and Reanimated 2 with a game-state machine managed via useReducer, selecting quiz words from the favorites list or a curated beginner word pool from SQLite.
How it works:
  - Quiz screen presents the word's meaning and example sentence as a clue, then displays shuffled letter tiles that kids drag into order
  - Correct arrangement triggers a confetti burst animation via react-native-confetti-cannon and records the attempt in a local progress table
  - Difficulty adapts by word length: 3–5 letter words for ages 2–6, 6–10 letter words for ages 7–12, selectable in settings
Files: New src/screens/SpellingQuizScreen.tsx, New src/components/LetterTile.tsx, New src/components/LetterDropZone.tsx, New src/db/progressRepository.ts, update src/navigation/AppNavigator.tsx
Cost: $0
Impact: HIGH - Active recall through spelling games produces stronger retention than passive reading, making this the core learning loop

3.3 Progress Tracker & Streak Counter
What: Shows kids how many words they have learned and how many days in a row they have practiced, motivating them to keep going.
AI Approach: AI agent builds a stats dashboard screen reading from the local progress SQLite table, computing streaks using a pure date-diff algorithm and rendering animated counters and a calendar heatmap using react-native-svg.
How it works:
  - Progress screen shows total words looked up, total quiz attempts, correct spelling rate, and a current daily streak count
  - Calendar heatmap renders the last 30 days with color intensity reflecting activity level, drawn with react-native-svg paths
  - Streak counter resets if a day is skipped and displays a flame icon animation on active days using Lottie to reinforce the habit
Files: New src/screens/ProgressScreen.tsx, New src/components/StreakCounter.tsx, New src/components/CalendarHeatmap.tsx, New src/hooks/useProgress.ts, update src/db/progressRepository.ts
Cost: $0
Impact: MEDIUM - Visual progress feedback is a proven motivator for children and encourages parents to engage with the app alongside kids

3.4 Parental Settings & Age Filter
What: Lets parents set their child's age group so the app automatically shows words and quiz difficulty appropriate for that child's reading level.
AI Approach: AI agent builds a PIN-gated settings screen using a four-digit code stored in expo-secure-store, with age group selection persisted to AsyncStorage that filters the SQLite word query by a difficulty_level column.
How it works:
  - Parents access settings by entering a four-digit PIN, preventing kids from accidentally changing preferences
  - Age group selector offers three bands: Beginner (2–4), Explorer (5–8), and Advanced (9–12), each mapped to a difficulty tier in the database
  - All word queries, quiz selections, and example sentences filter by the active difficulty tier transparently throughout the app
Files: New src/screens/ParentalSettingsScreen.tsx, New src/components/PinGate.tsx, New src/hooks/useAgeGroup.ts, update src/db/wordRepository.ts, update src/db/schema.sql
Cost: $0
Impact: MEDIUM - Age-appropriate content filtering ensures a 3-year-old and a 12-year-old both get a relevant and appropriately challenging experience