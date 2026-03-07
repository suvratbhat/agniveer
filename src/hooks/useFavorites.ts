// src/hooks/useFavorites.ts

import { useState, useEffect, useCallback } from 'react';
import { FavoriteWord, addFavorite as addFavoriteRepo, removeFavorite as removeFavoriteRepo, getFavorites, isFavorite as isFavoriteRepo } from '../db/favoritesRepository';
import { Word } from '../db/wordRepository'; // Needed for toggling and passing full word object

interface UseFavoritesResult {
    favoriteWords: FavoriteWord[];
    isLoading: boolean;
    isFavorite: (wordId: number) => Promise<boolean>;
    addFavorite: (word: Word) => Promise<void>;
    removeFavorite: (wordId: number) => Promise<void>;
    toggleFavorite: (word: Word) => Promise<void>;
}

export const useFavorites = (): UseFavoritesResult => {
    const [favoriteWords, setFavoriteWords] = useState<FavoriteWord[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    // Fetch initial favorites when the component mounts
    useEffect(() => {
        const fetchFavorites = async () => {
            setIsLoading(true);
            try {
                const words = await getFavorites();
                setFavoriteWords(words);
            } catch (error) {
                console.error("Failed to fetch favorites:", error);
                // Optionally set an error state here
            } finally {
                setIsLoading(false);
            }
        };
        fetchFavorites();
    }, []); // Empty dependency array means this runs once on mount

    // Function to check if a word is a favorite
    const checkIsFavorite = useCallback(async (wordId: number): Promise<boolean> => {
        try {
            return await isFavoriteRepo(wordId);
        } catch (error) {
            console.error(`Error checking favorite status for word ID ${wordId}:`, error);
            return false; // Assume not favorite if error
        }
    }, []);

    // Function to add a favorite
    const handleAddFavorite = useCallback(async (word: Word) => {
        const now = new Date();
        try {
            const added = await addFavoriteRepo(word.id, now);
            if (added) {
                // Optimistic UI update: Add the word to the state immediately
                // Prepend to the list to show most recently added at the top
                setFavoriteWords(prev => [{ ...word, added_at: now.toISOString() }, ...prev]);
            }
        } catch (error) {
            console.error(`Error adding favorite for word ID ${word.id}:`, error);
        }
    }, []);

    // Function to remove a favorite
    const handleRemoveFavorite = useCallback(async (wordId: number) => {
        try {
            const removed = await removeFavoriteRepo(wordId);
            if (removed) {
                // Optimistic UI update: Remove the word from the state
                setFavoriteWords(prev => prev.filter(fav => fav.id !== wordId));
            }
        } catch (error) {
            console.error(`Error removing favorite for word ID ${wordId}:`, error);
        }
    }, []);

    // Function to toggle favorite status
    const handleToggleFavorite = useCallback(async (word: Word) => {
        const currentlyFavorited = await checkIsFavorite(word.id);
        if (currentlyFavorited) {
            await handleRemoveFavorite(word.id);
        } else {
            await handleAddFavorite(word);
        }
    }, [checkIsFavorite, handleAddFavorite, handleRemoveFavorite]); // Ensure all dependencies are listed

    return {
        favoriteWords,
        isLoading,
        isFavorite: checkIsFavorite,
        addFavorite: handleAddFavorite,
        removeFavorite: handleRemoveFavorite,
        toggleFavorite: handleToggleFavorite,
    };
};
