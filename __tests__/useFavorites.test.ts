// __tests__/useFavorites.test.ts

import React from 'react';
import { renderHook, act } from '@testing-library/react-hooks';
import { useFavorites } from '../src/hooks/useFavorites';
import { FavoriteWord } from '../src/db/favoritesRepository';
import { Word } from '../src/db/wordRepository';

// Mock the entire favoritesRepository module
const mockFavoritesRepo = {
  addFavorite: jest.fn(),
  removeFavorite: jest.fn(),
  getFavorites: jest.fn(),
  isFavorite: jest.fn(),
};

// Mock the module containing the favorites repository functions
jest.mock('../src/db/favoritesRepository', () => ({
  ...jest.requireActual('../src/db/favoritesRepository'), // Keep other exports if any
  addFavorite: mockFavoritesRepo.addFavorite,
  removeFavorite: mockFavoritesRepo.removeFavorite,
  getFavorites: mockFavoritesRepo.getFavorites,
  isFavorite: mockFavoritesRepo.isFavorite,
}));

// Mock Word data
const mockWord1: Word = { id: 1, english_word: 'Apple', english_meaning: 'A fruit', audio_path: 'apple.mp3' };
const mockWord2: Word = { id: 2, english_word: 'Banana', english_meaning: 'A yellow fruit', audio_path: 'banana.mp3' };

// Mock FavoriteWord data for the hook's state
const mockFavoriteWord1: FavoriteWord = { ...mockWord1, added_at: new Date().toISOString() };
const mockFavoriteWord2: FavoriteWord = { ...mockWord2, added_at: new Date(Date.now() - 86400000).toISOString() }; // yesterday

describe('useFavorites hook', () => {
  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();

    // Default successful mock implementations
    mockFavoritesRepo.addFavorite.mockResolvedValue(true);
    mockFavoritesRepo.removeFavorite.mockResolvedValue(true);
    mockFavoritesRepo.getFavorites.mockResolvedValue([]); // Default to empty
    mockFavoritesRepo.isFavorite.mockResolvedValue(false); // Default to not favorite
  });

  // Test Case 1: Initial fetch on mount
  it('should fetch initial favorites on mount and update state', async () => {
    const initialFavorites: FavoriteWord[] = [mockFavoriteWord1, mockFavoriteWord2];
    mockFavoritesRepo.getFavorites.mockResolvedValue(initialFavorites);

    const { result, waitForNextUpdate } = renderHook(() => useFavorites());

    // Initially, loading should be true
    expect(result.current.isLoading).toBe(true);
    expect(result.current.favoriteWords).toEqual([]);

    // Wait for useEffect to complete
    await waitForNextUpdate();

    expect(mockFavoritesRepo.getFavorites).toHaveBeenCalledTimes(1);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.favoriteWords).toEqual(initialFavorites);
  });

  // Test Case 2: isFavorite function
  it('isFavorite should call the repository function and return its result', async () => {
    mockFavoritesRepo.isFavorite.mockResolvedValue(true);
    const { result, waitForNextUpdate } = renderHook(() => useFavorites());
    await waitForNextUpdate(); // Wait for initial fetch

    const isFav = await result.current.isFavorite(mockWord1.id);

    expect(mockFavoritesRepo.isFavorite).toHaveBeenCalledWith(mockWord1.id);
    expect(isFav).toBe(true);
  });

  // Test Case 3: addFavorite function - happy path and optimistic update
  it('addFavorite should call repository, and optimistically update state', async () => {
    const { result, waitForNextUpdate } = renderHook(() => useFavorites());
    await waitForNextUpdate(); // Wait for initial fetch

    // Set initial state to have one favorite for testing prepend
    mockFavoritesRepo.getFavorites.mockResolvedValue([mockFavoriteWord2]);
    await waitForNextUpdate(); // Re-fetch to set state

    // Add a new favorite
    await act(async () => {
      await result.current.addFavorite(mockWord1);
    });

    expect(mockFavoritesRepo.addFavorite).toHaveBeenCalledTimes(1);
    expect(mockFavoritesRepo.addFavorite).toHaveBeenCalledWith(mockWord1.id, expect.any(Date));

    // Check if the state was updated optimistically (new favorite prepended)
    expect(result.current.favoriteWords.length).toBe(2);
    expect(result.current.favoriteWords[0].id).toBe(mockWord1.id); // New item should be first
    expect(result.current.favoriteWords[1].id).toBe(mockWord2.id); // Old item should be second
  });

  // Test Case 4: removeFavorite function - happy path and optimistic update
  it('removeFavorite should call repository, and optimistically update state', async () => {
    const initialFavorites: FavoriteWord[] = [mockFavoriteWord1, mockFavoriteWord2];
    mockFavoritesRepo.getFavorites.mockResolvedValue(initialFavorites);
    const { result, waitForNextUpdate } = renderHook(() => useFavorites());
    await waitForNextUpdate(); // Wait for initial fetch

    // Remove a favorite
    await act(async () => {
      await result.current.removeFavorite(mockWord1.id);
    });

    expect(mockFavoritesRepo.removeFavorite).toHaveBeenCalledTimes(1);
    expect(mockFavoritesRepo.removeFavorite).toHaveBeenCalledWith(mockWord1.id);

    // Check if the state was updated optimistically
    expect(result.current.favoriteWords.length).toBe(1);
    expect(result.current.favoriteWords[0].id).toBe(mockWord2.id);
  });

  // Test Case 5: toggleFavorite - when not favorited
  it('toggleFavorite should call addFavorite when the word is not currently favorited', async () => {
    mockFavoritesRepo.isFavorite.mockResolvedValue(false); // Word is not favorited
    const { result, waitForNextUpdate } = renderHook(() => useFavorites());
    await waitForNextUpdate();

    // Spy on addFavorite to check if it's called
    const addFavSpy = jest.spyOn(mockFavoritesRepo, 'addFavorite');
    addFavSpy.mockResolvedValue(true); // Mock addFavorite to succeed

    await act(async () => {
      await result.current.toggleFavorite(mockWord1);
    });

    expect(mockFavoritesRepo.isFavorite).toHaveBeenCalledWith(mockWord1.id);
    expect(addFavSpy).toHaveBeenCalledTimes(1);
    expect(addFavSpy).toHaveBeenCalledWith(mockWord1.id, expect.any(Date));
    expect(mockFavoritesRepo.removeFavorite).not.toHaveBeenCalled(); // Ensure removeFavorite is NOT called
  });

  // Test Case 6: toggleFavorite - when already favorited
  it('toggleFavorite should call removeFavorite when the word is currently favorited', async () => {
    mockFavoritesRepo.isFavorite.mockResolvedValue(true); // Word is favorited
    const { result, waitForNextUpdate } = renderHook(() => useFavorites());
    await waitForNextUpdate();

    // Spy on removeFavorite to check if it's called
    const removeFavSpy = jest.spyOn(mockFavoritesRepo, 'removeFavorite');
    removeFavSpy.mockResolvedValue(true); // Mock removeFavorite to succeed

    await act(async () => {
      await result.current.toggleFavorite(mockWord1);
    });

    expect(mockFavoritesRepo.isFavorite).toHaveBeenCalledWith(mockWord1.id);
    expect(removeFavSpy).toHaveBeenCalledTimes(1);
    expect(removeFavSpy).toHaveBeenCalledWith(mockWord1.id);
    expect(mockFavoritesRepo.addFavorite).not.toHaveBeenCalled(); // Ensure addFavorite is NOT called
  });

  // Test Case 7: Error handling in addFavorite during toggle
  it('toggleFavorite should handle errors from addFavorite gracefully', async () => {
    mockFavoritesRepo.isFavorite.mockResolvedValue(false); // Not favorited
    mockFavoritesRepo.addFavorite.mockRejectedValue(new Error('Failed to add'));

    const { result, waitForNextUpdate } = renderHook(() => useFavorites());
    await waitForNextUpdate();

    // Initial state for testing optimistic update reversal
    mockFavoritesRepo.getFavorites.mockResolvedValue([mockFavoriteWord2]);
    await waitForNextUpdate();
    const initialWords = result.current.favoriteWords; // Store initial state

    await act(async () => {
      await result.current.toggleFavorite(mockWord1);
    });

    expect(mockFavoritesRepo.isFavorite).toHaveBeenCalledWith(mockWord1.id);
    expect(mockFavoritesRepo.addFavorite).toHaveBeenCalledTimes(1);
    // The state should revert to its original value if addFavorite fails
    expect(result.current.favoriteWords).toEqual(initialWords);
  });

  // Test Case 8: Error handling in removeFavorite during toggle
  it('toggleFavorite should handle errors from removeFavorite gracefully', async () => {
    mockFavoritesRepo.isFavorite.mockResolvedValue(true); // Favorited
    mockFavoritesRepo.removeFavorite.mockRejectedValue(new Error('Failed to remove'));

    const initialFavorites: FavoriteWord[] = [mockFavoriteWord1, mockFavoriteWord2];
    mockFavoritesRepo.getFavorites.mockResolvedValue(initialFavorites);
    const { result, waitForNextUpdate } = renderHook(() => useFavorites());
    await waitForNextUpdate(); // Wait for initial fetch

    const initialWords = result.current.favoriteWords; // Store initial state

    await act(async () => {
      await result.current.toggleFavorite(mockWord1);
    });

    expect(mockFavoritesRepo.isFavorite).toHaveBeenCalledWith(mockWord1.id);
    expect(mockFavoritesRepo.removeFavorite).toHaveBeenCalledTimes(1);
    // The state should revert to its original value if removeFavorite fails
    expect(result.current.favoriteWords).toEqual(initialWords);
  });

  // Test Case 9: Error handling during initial fetch
  it('should handle errors during initial fetch gracefully', async () => {
    const fetchError = new Error('Failed to fetch favorites from DB');
    mockFavoritesRepo.getFavorites.mockRejectedValue(fetchError);

    const { result, waitForNextUpdate } = renderHook(() => useFavorites());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.favoriteWords).toEqual([]);

    await waitForNextUpdate(); // Wait for useEffect to complete with error

    expect(mockFavoritesRepo.getFavorites).toHaveBeenCalledTimes(1);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.favoriteWords).toEqual([]); // Should remain empty on error
    // Optionally check if error was logged or handled
  });
});
