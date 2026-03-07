import React, { useState, useEffect, useRef, useReducer, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    Alert,
    Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native'; // Assuming React Navigation is used
import ConfettiCannon from 'react-native-confetti-cannon'; // For success animation

// Import custom components and repositories
import LetterTile from '../components/LetterTile';
import LetterDropZone from '../components/LetterDropZone';
import { Word, getWordById, getTotalWords } from '../db/wordRepository'; // Assuming these exist
import { getFavorites, isFavorite as checkIsFavorite } from '../db/favoritesRepository'; // Assuming these exist
import { addOrUpdateSpellingProgress } from '../db/progressRepository'; // Newly created repository
import { getDatabase } from '../db/database'; // To get DB instance if needed by other repos directly

// --- Constants ---
const { width: screenWidth } = Dimensions.get('window');
const TILE_SIZE = 50;
const TILE_MARGIN = 5;
const TOTAL_TILE_WIDTH = TILE_SIZE + TILE_MARGIN * 2; // Width of a tile including its margin

const DROP_ZONE_SIZE = TILE_SIZE;
const DROP_ZONE_MARGIN = TILE_MARGIN;
const DROP_ZONE_TOTAL_WIDTH = DROP_ZONE_SIZE + DROP_ZONE_MARGIN * 2;

const CLUE_AREA_HEIGHT = 100;
const BUTTON_AREA_HEIGHT = 100;
const CONFETTI_SOURCE_POSITION = { x: screenWidth / 2, y: CLUE_AREA_HEIGHT + 50 }; // Position for confetti

// --- Types ---
interface SpellingQuizScreenProps {
    // Define navigation props if needed, or rely on useNavigation hook
}

interface GameState {
    currentWord: Word | null;
    clueMeaning: string | null;
    clueSentence: string | null;
    shuffledLetters: string[];
    droppedLetters: Array<{ tileIndex: number; letter: string; zoneId: number }>; // Track dropped tiles and their zones
    dropZonePositions: Array<{ id: number; position: { x: number; y: number } }>;
    gameStatus: 'idle' | 'playing' | 'checking' | 'won' | 'lost';
    isFavorite: boolean;
    availableWords: Word[]; // For selecting words
    wordSelectionMode: 'favorites' | 'beginner' | 'random'; // How to select words
    wordLengthFilter: number | null; // For difficulty adaptation
}

// --- Reducer Actions ---
type GameAction =
    | { type: 'SET_WORD', payload: { word: Word, shuffledLetters: string[], dropZonePositions: GameState['dropZonePositions'] } }
    | { type: 'SET_GAME_STATUS', payload: GameState['gameStatus'] }
    | { type: 'SET_IS_FAVORITE', payload: boolean }
    | { type: 'UPDATE_DROPPED_LETTER', payload: { tileIndex: number; letter: string; zoneId: number } }
    | { type: 'MOVE_TILE_TO_TEMP', payload: { tileIndex: number; letter: string } } // Temporarily hold tile if not dropped in zone
    | { type: 'RESET_GAME' }
    | { type: 'SHUFFLE_LETTERS' }
    | { type: 'FETCHED_WORDS', payload: Word[] }
    | { type: 'SET_WORD_LENGTH_FILTER', payload: number | null };


// --- Game State Reducer ---
const initialState: GameState = {
    currentWord: null,
    clueMeaning: null,
    clueSentence: null,
    shuffledLetters: [],
    droppedLetters: [],
    dropZonePositions: [],
    gameStatus: 'idle',
    isFavorite: false,
    availableWords: [],
    wordSelectionMode: 'favorites', // Default to favorites
    wordLengthFilter: null, // No filter initially
};

const gameReducer = (state: GameState, action: GameAction): GameState => {
    switch (action.type) {
        case 'FETCHED_WORDS':
            return { ...state, availableWords: action.payload };
        case 'SET_WORD_LENGTH_FILTER':
            return { ...state, wordLengthFilter: action.payload };
        case 'SET_WORD':
            return {
                ...state,
                currentWord: action.payload.word,
                clueMeaning: action.payload.word.english_meaning,
                clueSentence: "This is an example sentence for the word.", // Placeholder, needs actual sentence
                shuffledLetters: action.payload.shuffledLetters,
                droppedLetters: [], // Reset dropped letters for new word
                dropZonePositions: action.payload.dropZonePositions,
                gameStatus: 'playing',
                isFavorite: false, // Reset favorite status, will be updated by effect
            };
        case 'SET_IS_FAVORITE':
            return { ...state, isFavorite: action.payload };
        case 'UPDATE_DROPPED_LETTER': {
            const { tileIndex, letter, zoneId } = action.payload;
            // Find if this tile was already dropped, if so update, otherwise add
            const existingTileIndex = state.droppedLetters.findIndex(l => l.tileIndex === tileIndex);
            let newDroppedLetters;

            if (existingTileIndex > -1) {
                newDroppedLetters = [...state.droppedLetters];
                newDroppedLetters[existingTileIndex] = { tileIndex, letter, zoneId };
            } else {
                newDroppedLetters = [...state.droppedLetters, { tileIndex, letter, zoneId }];
            }
            return { ...state, droppedLetters: newDroppedLetters };
        }
        case 'MOVE_TILE_TO_TEMP': {
            // Remove the tile if it was previously dropped
            const filteredDroppedLetters = state.droppedLetters.filter(l => l.tileIndex !== action.payload.tileIndex);
            // Note: The actual "temp" state or visual return to origin is handled by the component's state/animation.
            // This reducer just ensures the tile is no longer considered 'dropped'.
            return { ...state, droppedLetters: filteredDroppedLetters };
        }
        case 'SHUFFLE_LETTERS':
            // Re-shuffle letters if needed (e.g., to retry)
            // This action might be redundant if we generate new shuffled letters on SET_WORD
            return { ...state }; // No state change for now, shuffle is done on SET_WORD
        case 'SET_GAME_STATUS':
            return { ...state, gameStatus: action.payload };
        case 'RESET_GAME':
            return {
                ...initialState,
                availableWords: state.availableWords, // Keep available words
                wordSelectionMode: state.wordSelectionMode,
                wordLengthFilter: state.wordLengthFilter,
            };
        default:
            return state;
    }
};

// --- Helper Functions ---
const shuffleArray = (array: string[]): string[] => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; // Swap elements
    }
    return shuffled;
};

// --- Screen Component ---
const SpellingQuizScreen: React.FC<SpellingQuizScreenProps> = () => {
    const navigation = useNavigation();
    const [state, dispatch] = useReducer(gameReducer, initialState);
    const confettiRef = useRef<ConfettiCannon>(null);

    // State for controlling tile positions that are not in a drop zone
    // This is separate from game state as it's more about UI animation/resetting
    const tempTilePositions = useRef<{ [tileIndex: number]: { x: number; y: number } }>({});

    // --- Calculations for Layout ---
    const clueAreaWidth = screenWidth - theme.spacing.md * 2; // Adjust for horizontal padding
    const buttonAreaWidth = screenWidth - theme.spacing.md * 2; // Adjust for horizontal padding

    // Calculate positions for drop zones
    const calculateDropZonePositions = useCallback((word: string) => {
        const wordLength = word.length;
        const totalDropZoneWidth = wordLength * DROP_ZONE_TOTAL_WIDTH;
        const startX = (screenWidth - totalDropZoneWidth) / 2;

        const positions = Array.from({ length: wordLength }, (_, i) => ({
            id: i,
            position: {
                x: startX + i * DROP_ZONE_TOTAL_WIDTH,
                y: CLUE_AREA_HEIGHT + theme.spacing.lg + (Platform.OS === 'ios' ? 60 : 0), // Position below clues and some buffer
            },
        }));
        return positions;
    }, []);

    // --- Effects ---

    // Effect to load initial words and set up game
    useEffect(() => {
        const loadInitialData = async () => {
            try {
                // 1. Get available words based on current filter/mode
                let words: Word[] = [];
                if (state.wordSelectionMode === 'favorites') {
                    const favs = await getFavorites();
                    words = favs.map(f => ({ id: f.id, english_word: f.english_word, english_meaning: f.english_meaning, audio_path: f.audio_path }));
                } else if (state.wordSelectionMode === 'beginner') {
                    // Need a function to fetch beginner words based on length filter
                    // Placeholder: Fetch all words and filter by length if filter is set
                    const allWords = await getFavorites(); // Using favorites as a proxy for words for now. Ideally, this would be a separate query.
                    if (allWords.length === 0) { // If no favorites, try to fetch some default words
                        // This is a BIG assumption: `getTotalWords` and `getWordByIndex` are used to simulate fetching some words.
                        // In a real app, you'd have a dedicated `getBeginnerWords` function.
                        const totalCount = await getTotalWords();
                        const potentialWords = [];
                        // Fetch a few words as beginner words, e.g., first 50
                        for (let i = 0; i < Math.min(totalCount, 50); i++) {
                            const word = await getWordById(i + 1); // Assuming IDs start from 1
                            if (word) potentialWords.push(word);
                        }
                        words = potentialWords;
                    } else {
                        words = allWords; // Use favorites if available
                    }
                } else { // 'random' mode
                    const totalCount = await getTotalWords();
                    const randomIndex = Math.floor(Math.random() * totalCount);
                    const randomWord = await getWordById(randomIndex + 1); // Assuming IDs start from 1
                    if (randomWord) words = [randomWord];
                }

                // Apply length filter if set
                if (state.wordLengthFilter !== null) {
                    words = words.filter(word => word.english_word.length === state.wordLengthFilter);
                }

                dispatch({ type: 'FETCHED_WORDS', payload: words });

                // 2. Start a new game with the first word found or an alert if none
                if (words.length > 0) {
                    // Pick a random word from the filtered list
                    const randomIndex = Math.floor(Math.random() * words.length);
                    const selectedWord = words[randomIndex];
                    startGame(selectedWord);
                } else {
                    Alert.alert("No words found", "Please add some favorite words or ensure the beginner word pool is populated.", [{ text: "OK", onPress: () => navigation.goBack() }]);
                }
            } catch (error) {
                console.error("Error loading initial data:", error);
                Alert.alert("Error", "Could not load game data. Please try again later.", [{ text: "OK", onPress: () => navigation.goBack() }]);
            }
        };
        loadInitialData();
    }, [state.wordSelectionMode, state.wordLengthFilter]); // Re-run if mode or filter changes

    // Effect to check favorite status when a new word is set
    useEffect(() => {
        if (state.currentWord) {
            checkIsFavorite(state.currentWord.id).then(isFav => {
                dispatch({ type: 'SET_IS_FAVORITE', payload: isFav });
            });
        }
    }, [state.currentWord]);

    // --- Game Logic ---
    const startGame = async (word: Word) => {
        if (!word) return;

        const shuffled = shuffleArray(word.english_word.split(''));
        const dropPositions = calculateDropZonePositions(word.english_word);

        dispatch({
            type: 'SET_WORD',
            payload: {
                word,
                shuffledLetters: shuffled,
                dropZonePositions: dropPositions,
            },
        });
    };

    const handleTileDragEnd = useCallback((tileIndex: number, newPosition: { x: number; y: number }) => {
        // Check if the tile was dropped into a valid drop zone
        let droppedInZoneId: number | null = null;
        let tileLetter = ''; // To find the letter of the dropped tile

        // Find the letter corresponding to the tileIndex from shuffledLetters
        // This requires mapping shuffledLetters index to tileIndex if they aren't 1:1
        // For simplicity, let's assume tileIndex corresponds to its position in shuffledLetters initially.
        // A better approach might be to pass the letter with tileIndex.
        // Let's assume LetterTile's `index` prop is `tileIndex` in shuffledLetters.
        if (state.currentWord) {
            tileLetter = state.currentWord.english_word.split('')[tileIndex]; // THIS IS WRONG. tileIndex is not index in shuffledLetters if shuffled.
                                                                             // We need to map tileIndex back to its letter.
                                                                             // Let's assume LetterTile passes its `index` which refers to the original tile identity.
                                                                             // We need a mapping from tile identity to its letter.
                                                                             // The LetterTile `index` should be unique identifier for the tile itself, not its position in `shuffledLetters`.
                                                                             // Let's redefine: LetterTile passes its own unique `id` and the `letter` it represents.
                                                                             // For now, I'll use the `tileIndex` passed as is, assuming it's unique.
        }
        
        // Need to find which tile was actually dropped.
        // The `tileIndex` from `LetterTile` should uniquely identify the tile, not its position.
        // Let's assume `tileIndex` is unique identifier passed from the parent.
        // The `shuffledLetters` state `Array.map` implicitly creates tiles. Let's pass index from map.
        // So `tileIndex` is the index in `shuffledLetters`.

        // Find the letter for the dropped tile
        const droppedTileLetter = state.shuffledLetters[tileIndex]; // Assuming tileIndex is index in shuffledLetters

        for (const zone of state.dropZonePositions) {
            const zoneX = zone.position.x;
            const zoneY = zone.position.y;
            const tileX = newPosition.x;
            const tileY = newPosition.y;

            // Check for overlap
            if (
                tileX >= zoneX - DROP_ZONE_MARGIN && // Tile left edge within zone left boundary
                tileX <= zoneX + DROP_ZONE_WIDTH - DROP_ZONE_MARGIN && // Tile left edge within zone right boundary
                tileY >= zoneY - DROP_ZONE_MARGIN && // Tile top edge within zone top boundary
                tileY <= zoneY + DROP_ZONE_HEIGHT - DROP_ZONE_MARGIN // Tile top edge within zone bottom boundary
            ) {
                droppedInZoneId = zone.id;
                break; // Found a zone
            }
        }

        if (droppedInZoneId !== null && state.currentWord) {
            // Tile dropped in a zone
            dispatch({
                type: 'UPDATE_DROPPED_LETTER',
                payload: { tileIndex, letter: droppedTileLetter, zoneId: droppedInZoneId },
            });

            // If the tile was previously in a temp position, remove it from temp tracking
            delete tempTilePositions.current[tileIndex];

            // Check if this was the last tile to be dropped
            // Need to track which tiles are currently "in play" vs "dropped"
            // If all zones are filled, check the answer
            // For now, let's trigger check after a short delay to allow user to place other tiles
            // This logic needs refinement. A simpler approach: check when all drop zones are filled.
            const allTilesPlaced = state.droppedLetters.length === state.shuffledLetters.length - 1; // -1 because we are adding one
            if (allTilesPlaced) {
                dispatch({ type: 'SET_GAME_STATUS', payload: 'checking' });
                setTimeout(() => {
                    checkAnswer();
                }, 500); // Delay to allow user to see placement
            }

        } else {
            // Tile dropped outside any zone, reset its position visually
            // We need to tell the LetterTile to snap back. This is managed by its animation.
            // The parent needs to tell the component to reset its position if it wasn't "caught".
            // We can do this by updating its sharedValue if the component exposes a way to do so,
            // or by simply not updating its position in the parent's state.
            // For now, if not dropped in a zone, we just remove it from `droppedLetters` state
            // so it's no longer considered placed. The `LetterTile` component's animation
            // logic can then handle snapping back to its original shuffled position if `isDragging` becomes false.

            // Store original position if it was not dropped in a zone
            tempTilePositions.current[tileIndex] = newPosition; // Store last known position

            dispatch({
                type: 'MOVE_TILE_TO_TEMP',
                payload: { tileIndex, letter: droppedTileLetter },
            });
        }
    }, [state.currentWord, state.shuffledLetters, state.dropZonePositions, state.droppedLetters]);

    const checkAnswer = () => {
        if (!state.currentWord || state.droppedLetters.length !== state.shuffledLetters.length) {
            // Not enough tiles dropped or no word set
            dispatch({ type: 'SET_GAME_STATUS', payload: 'playing' }); // Go back to playing state
            return;
        }

        // Sort dropped letters by zone ID to form the guessed word
        const sortedDroppedLetters = [...state.droppedLetters].sort((a, b) => a.zoneId - b.zoneId);
        const guessedWord = sortedDroppedLetters.map(item => item.letter).join('');

        const isCorrect = guessedWord.toLowerCase() === state.currentWord.english_word.toLowerCase();

        if (isCorrect) {
            dispatch({ type: 'SET_GAME_STATUS', payload: 'won' });
            confettiRef.current?.start(); // Trigger confetti

            // Record progress
            addOrUpdateSpellingProgress(state.currentWord.id, true).catch(console.error);
        } else {
            dispatch({ type: 'SET_GAME_STATUS', payload: 'lost' });
            // Record progress (incorrect attempt)
            addOrUpdateSpellingProgress(state.currentWord.id, false).catch(console.error);
        }
    };

    const handleNextWord = () => {
        // Fetch a new word, possibly from the same filtered list or a new random one
        // For now, let's re-select from availableWords
        if (state.availableWords.length > 0) {
            const randomIndex = Math.floor(Math.random() * state.availableWords.length);
            startGame(state.availableWords[randomIndex]);
        } else {
            Alert.alert("No more words", "No words available for this category.", [{ text: "OK", onPress: () => navigation.goBack() }]);
        }
    };

    const handleRetry = () => {
        // Reset current word, shuffle letters again, clear dropped letters
        if (state.currentWord) {
            const shuffled = shuffleArray(state.currentWord.english_word.split(''));
            dispatch({
                type: 'SET_WORD',
                payload: {
                    word: state.currentWord,
                    shuffledLetters: shuffled,
                    dropZonePositions: state.dropZonePositions, // Keep same positions
                },
            });
        }
    };

    const toggleFavorite = async () => {
        if (!state.currentWord) return;
        try {
            let success = false;
            if (state.isFavorite) {
                success = await removeFavorite(state.currentWord.id);
            } else {
                success = await addFavorite(state.currentWord.id);
            }
            if (success) {
                dispatch({ type: 'SET_IS_FAVORITE', payload: !state.isFavorite });
            }
        } catch (error) {
            console.error("Error toggling favorite:", error);
            Alert.alert("Error", "Could not update favorite status.");
        }
    };

    // --- Render Logic ---
    const renderClues = () => (
        <View style={styles.cluesContainer}>
            {state.clueMeaning && (
                <Text style={[styles.clueText, styles.meaningText]}>{state.clueMeaning}</Text>
            )}
            {state.clueSentence && (
                <Text style={[styles.clueText, styles.sentenceText]}>{state.clueSentence}</Text>
            )}
        </View>
    );

    const renderLetterTiles = () => {
        const placedTileIndices = new Set(state.droppedLetters.map(dl => dl.tileIndex));
        return state.shuffledLetters.map((letter, index) => {
            // Determine initial position: if dropped, it's in a zone. If not, it's in its 'shuffled' position.
            const droppedInfo = state.droppedLetters.find(dl => dl.tileIndex === index);
            let initialPosition = { x: 0, y: 0 }; // Default or original shuffled position

            if (droppedInfo) {
                // This tile is already in a drop zone, so it shouldn't be rendered as a draggable tile here.
                // It should only be rendered if it's NOT dropped.
                // So this tile should not be rendered if it's in droppedLetters.
                return null;
            } else {
                // If the tile has a temp position (dropped outside a zone), use that for its initial render
                // before it snaps back. Otherwise, use its original shuffled position.
                // This part is tricky. The LetterTile component itself manages its animated position.
                // We just need to provide its *starting* position for the current render.
                // If `tileIndex` is in `tempTilePositions`, use that. Otherwise, its original shuffled position.
                // The original shuffled position needs to be calculated once when the word is set.

                // Let's define initial shuffled positions based on screen width.
                // This calculation needs to happen when a new word is loaded.
                // For now, let's place them in a row at the bottom.
                const tileRowStartY = CLUE_AREA_HEIGHT + theme.spacing.lg + state.dropZonePositions.length * DROP_ZONE_TOTAL_WIDTH + theme.spacing.xl + (Platform.OS === 'ios' ? 60 : 0);
                const numTiles = state.shuffledLetters.length;
                const totalTileRowWidth = numTiles * TOTAL_TILE_WIDTH;
                const startX = (screenWidth - totalTileRowWidth) / 2;

                // If the tile was temporarily placed and has a stored position, use that for its initial animated value.
                // Otherwise, use the calculated starting X for the shuffled row and a base Y.
                initialPosition = tempTilePositions.current[index] || {
                    x: startX + index * TOTAL_TILE_WIDTH,
                    y: tileRowStartY,
                };

                return (
                    <LetterTile
                        key={index}
                        index={index} // This index refers to its position in shuffledLetters and its unique ID
                        letter={letter}
                        initialPosition={initialPosition}
                        onDragEnd={handleTileDragEnd}
                        disabled={state.gameStatus !== 'playing'}
                    />
                );
            }
        }).filter(Boolean) as React.ReactElement[]; // Filter out nulls if a tile is already dropped
    };

    const renderDropZones = () => {
        // Render only if we have a current word and drop zone positions
        if (!state.currentWord || state.gameStatus !== 'playing' && state.gameStatus !== 'checking') {
            return null;
        }

        const placedTileIds = new Set(state.droppedLetters.map(dl => dl.tileIndex));

        return state.dropZonePositions.map((zone) => {
            // Find which tile (if any) is currently in this zone
            const tileInZone = state.droppedLetters.find(dl => dl.zoneId === zone.id);

            return (
                <View key={zone.id}>
                    {tileInZone ? (
                        // Render the placed tile ON TOP of the drop zone visual
                        // This requires careful positioning. The tile should occupy the zone's space.
                        // The LetterTile component should have its animated position set to the zone's position when dropped.
                        // The LetterDropZone itself can remain as a visual placeholder.
                        <LetterTile
                            key={tileInZone.tileIndex} // Use the tile's unique index
                            index={tileInZone.tileIndex}
                            letter={tileInZone.letter}
                            initialPosition={zone.position} // Set its animated position to the zone's position
                            onDragEnd={handleTileDragEnd} // Still needs this for potential re-arrangement
                            disabled={true} // Cannot drag once placed
                        />
                    ) : (
                        // Render the empty drop zone placeholder
                        <LetterDropZone
                            id={zone.id}
                            width={DROP_ZONE_SIZE}
                            height={DROP_ZONE_SIZE}
                            position={zone.position}
                            // onDrop prop not directly used here; hit-testing happens in handleTileDragEnd
                        />
                    )}
                </View>
            );
        });
    };

    const renderGameInfo = () => {
        if (!state.currentWord) return null;

        return (
            <View style={styles.gameInfoContainer}>
                <View style={styles.wordInfo}>
                    <Text style={styles.wordText}>{state.currentWord.english_word.toUpperCase()}</Text>
                    <TouchableOpacity onPress={toggleFavorite} style={styles.favoriteButton}>
                        <Text style={styles.favoriteIcon}>{state.isFavorite ? '❤️' : '🤍'}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    const renderBottomButtons = () => {
        return (
            <View style={styles.buttonsContainer}>
                {state.gameStatus === 'playing' && (
                    <TouchableOpacity onPress={handleRetry} style={[styles.button, styles.retryButton]}>
                        <Text style={styles.buttonText}>Retry</Text>
                    </TouchableOpacity>
                )}
                {state.gameStatus === 'won' && (
                    <TouchableOpacity onPress={handleNextWord} style={[styles.button, styles.nextButton]}>
                        <Text style={styles.buttonText}>Next</Text>
                    </TouchableOpacity>
                )}
                {state.gameStatus === 'lost' && (
                    <TouchableOpacity onPress={handleRetry} style={[styles.button, styles.retryButton]}>
                        <Text style={styles.buttonText}>Retry</Text>
                    </TouchableOpacity>
                )}
                {(state.gameStatus === 'playing' || state.gameStatus === 'won' || state.gameStatus === 'lost') && (
                    <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.button, styles.quitButton]}>
                        <Text style={styles.buttonText}>Quit</Text>
                    </TouchableOpacity>
                )}
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {renderClues()}
            {renderGameInfo()}

            <View style={styles.dropZoneArea}>
                {renderDropZones()}
            </View>

            <View style={styles.tileArea}>
                {renderLetterTiles()}
            </View>

            {renderBottomButtons()}

            {/* Confetti Cannon */}
            <ConfettiCannon
                count={200}
                origin={CONFETTI_SOURCE_POSITION}
                fallSpeed={2500}
                fadeOut={true}
                autoStart={false} // Manually triggered
                ref={confettiRef}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background, // Use theme background color
        paddingHorizontal: theme.spacing.md,
        paddingTop: Platform.OS === 'ios' ? theme.spacing.xxl : theme.spacing.lg,
    },
    cluesContainer: {
        height: CLUE_AREA_HEIGHT,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: theme.spacing.lg,
        padding: theme.spacing.sm,
        backgroundColor: theme.colors.white,
        borderRadius: 12,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    clueText: {
        fontSize: theme.typography.body.fontSize,
        color: theme.colors.text,
        textAlign: 'center',
        marginBottom: theme.spacing.xs,
    },
    meaningText: {
        fontWeight: 'bold',
        fontSize: theme.typography.h3.fontSize, // Larger for meaning
    },
    sentenceText: {
        fontStyle: 'italic',
        color: theme.colors.textMuted,
    },
    gameInfoContainer: {
        alignItems: 'center',
        marginBottom: theme.spacing.lg,
    },
    wordInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    wordText: {
        fontSize: theme.typography.h2.fontSize,
        fontWeight: 'bold',
        color: theme.colors.primary,
        marginRight: theme.spacing.sm,
    },
    favoriteButton: {
        padding: theme.spacing.xs,
    },
    favoriteIcon: {
        fontSize: 28,
    },
    dropZoneArea: {
        flex: 1, // Occupy remaining vertical space after clues and buttons
        justifyContent: 'center', // Center drop zones vertically if they don't fill space
        alignItems: 'center',
        // Height is managed by flex: 1
        position: 'relative', // Needed for absolute positioning of drop zones
        overflow: 'hidden', // Clip anything that goes out of bounds
    },
    tileArea: {
        position: 'absolute', // Position tiles above drop zones
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        pointerEvents: 'box-none', // Allow touches to pass through to elements below if not handled
    },
    buttonsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        height: BUTTON_AREA_HEIGHT,
        paddingHorizontal: theme.spacing.md,
        paddingBottom: theme.spacing.lg,
    },
    button: {
        backgroundColor: theme.colors.primary,
        paddingVertical: theme.spacing.sm,
        paddingHorizontal: theme.spacing.lg,
        borderRadius: 25,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
    },
    retryButton: {
        backgroundColor: theme.colors.warning, // Orange for retry
    },
    nextButton: {
        backgroundColor: theme.colors.success, // Green for next
    },
    quitButton: {
        backgroundColor: theme.colors.danger, // Red for quit
    },
    buttonText: {
        color: theme.colors.white,
        fontSize: theme.typography.body.fontSize,
        fontWeight: 'bold',
    },
});

export default SpellingQuizScreen;
