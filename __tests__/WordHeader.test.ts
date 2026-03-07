// __tests__/WordHeader.test.ts

import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import WordHeader from '../src/components/WordHeader';
import { useFavorites } from '../src/hooks/useFavorites';
import { Word } from '../src/db/wordRepository';

// Mock the useFavorites hook
jest.mock('../src/hooks/useFavorites');
const mockUseFavorites = useFavorites as jest.Mock;

// Mock data
const mockWord: Word = {
  id: 1,
  english_word: 'Example',
  english_meaning: 'A thing characteristic of its kind or illustrating a general rule.',
  audio_path: 'example.mp3',
};

describe('WordHeader Component', () => {
  const mockIsFavorite = jest.fn();
  const mockToggleFavorite = jest.fn();

  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();

    // Default mock implementations for the hook
    mockUseFavorites.mockReturnValue({
      isFavorite: mockIsFavorite,
      toggleFavorite: mockToggleFavorite,
      favoriteWords: [], // Not directly used by WordHeader, but part of hook return
      isLoading: false, // Default to not loading
      addFavorite: jest.fn(), // Mock other hook functions if needed
      removeFavorite: jest.fn(),
    });
  });

  // Test Case 1: Initial rendering - word and star icon
  it('renders the word and a star icon', () => {
    mockIsFavorite.mockResolvedValue(false); // Assume not favorited initially
    const { getByText, getByTestId } = render(<WordHeader word={mockWord} />);

    // Check if the word text is rendered
    expect(getByText(mockWord.english_word)).toBeTruthy();

    // Check if the star icon is rendered (using text '☆')
    // We need to find the star icon. Let's add testID to TouchableOpacity for easier targeting.
    // In the component, I will add testID="favoriteButton"
    const favoriteButton = getByTestId('favoriteButton');
    expect(favoriteButton).toBeTruthy();
    expect(favoriteButton.children.length).toBe(1); // Should contain the Text node for the star
    // Note: Checking the exact text of the star ('☆' or '★') depends on the isFavorite mock, handled below.
  });

  // Test Case 2: Initial state - not favorited (outline star)
  it('renders an outline star icon when the word is not favorited', async () => {
    mockIsFavorite.mockResolvedValue(false); // Word is NOT favorited
    const { getByTestId } = render(<WordHeader word={mockWord} />);
    const favoriteButton = getByTestId('favoriteButton');

    // Wait for the async isFavorite call to resolve and the UI to update
    await waitFor(() => {
      const starIcon = favoriteButton.children[0] as any; // Access Text node
      expect(starIcon.props.children).toBe('☆'); // Outline star
      expect(starIcon.props.style).toEqual(
        expect.arrayContaining([expect.objectContaining({ color: '#ccc' })]) // Outline star color
      );
    });
  });

  // Test Case 3: Initial state - favorited (filled star)
  it('renders a filled star icon when the word is favorited', async () => {
    mockIsFavorite.mockResolvedValue(true); // Word IS favorited
    const { getByTestId } = render(<WordHeader word={mockWord} />);
    const favoriteButton = getByTestId('favoriteButton');

    // Wait for the async isFavorite call to resolve and the UI to update
    await waitFor(() => {
      const starIcon = favoriteButton.children[0] as any; // Access Text node
      expect(starIcon.props.children).toBe('★'); // Filled star
      expect(starIcon.props.style).toEqual(
        expect.arrayContaining([expect.objectContaining({ color: '#FFD700' })]) // Filled star color
      );
    });
  });

  // Test Case 4: Toggling favorite - from not favorited to favorited
  it('calls toggleFavorite to add favorite when outline star is pressed', async () => {
    mockIsFavorite.mockResolvedValue(false); // Start as not favorited
    mockToggleFavorite.mockResolvedValue(undefined); // Mock successful toggle

    const { getByTestId } = render(<WordHeader word={mockWord} />);
    const favoriteButton = getByTestId('favoriteButton');

    await waitFor(() => { // Wait for initial render and isFavorite to resolve
      expect(getByTestId('favoriteButton').children[0].props.children).toBe('☆');
    });

    // Simulate a press event
    fireEvent.press(favoriteButton);

    // toggleFavorite should have been called
    expect(mockToggleFavorite).toHaveBeenCalledTimes(1);
    expect(mockToggleFavorite).toHaveBeenCalledWith(mockWord);

    // The UI should reflect the optimistic update immediately (filled star)
    // Note: The actual state update of favoriteWords in the hook is tested elsewhere.
    // Here we test the component's local state management for the star icon.
    const starIcon = favoriteButton.children[0] as any;
    expect(starIcon.props.children).toBe('★'); // Should now show filled star immediately
  });

  // Test Case 5: Toggling favorite - from favorited to not favorited
  it('calls toggleFavorite to remove favorite when filled star is pressed', async () => {
    mockIsFavorite.mockResolvedValue(true); // Start as favorited
    mockToggleFavorite.mockResolvedValue(undefined); // Mock successful toggle

    const { getByTestId } = render(<WordHeader word={mockWord} />);
    const favoriteButton = getByTestId('favoriteButton');

    await waitFor(() => { // Wait for initial render and isFavorite to resolve
      expect(getByTestId('favoriteButton').children[0].props.children).toBe('★');
    });

    // Simulate a press event
    fireEvent.press(favoriteButton);

    // toggleFavorite should have been called
    expect(mockToggleFavorite).toHaveBeenCalledTimes(1);
    expect(mockToggleFavorite).toHaveBeenCalledWith(mockWord);

    // The UI should reflect the optimistic update immediately (outline star)
    const starIcon = favoriteButton.children[0] as any;
    expect(starIcon.props.children).toBe('☆'); // Should now show outline star immediately
  });

  // Test Case 6: Handling loading state - button should be disabled
  it('favorite button should be disabled and show neutral state when loading favorite status', async () => {
    mockIsFavorite.mockReturnValue(new Promise(() => {})); // Simulate ongoing async call (never resolves)
    const { getByTestId } = render(<WordHeader word={mockWord} />);
    const favoriteButton = getByTestId('favoriteButton');

    // At this point, isFavorite is still pending, so loadingFavoriteStatus should be true
    // The component should render a neutral or default state, and the button should be disabled.
    // Let's mock the initial rendering to have a neutral star if loading.
    // In the component, I added default state and loadingFavoriteStatus to toggle.
    // We can't directly test the 'disabled' prop easily here without more setup for the button.
    // We'll check the star icon's appearance and assume it reflects loading state.

    // Let's simulate loading and check the icon state (it might show outline by default if not favorited)
    mockUseFavorites.mockReturnValue({
      isFavorite: jest.fn().mockReturnValue(Promise.resolve(false)), // Assume not favorited, but loading
      toggleFavorite: mockToggleFavorite,
      isLoading: true, // Mock the loading prop if it were used, but it's derived from isFavorite promise
      favoriteWords: [],
      addFavorite: jest.fn(),
      removeFavorite: jest.fn(),
    });

    // Need to re-render with mockUseFavorites having isLoading true
    jest.clearAllMocks();
    mockIsFavorite.mockReturnValue(Promise.resolve(false)); // Still pending
    mockUseFavorites.mockReturnValue({
      isFavorite: mockIsFavorite,
      toggleFavorite: mockToggleFavorite,
      favoriteWords: [],
      isLoading: true, // Mocking this is tricky, the component derives it from isFavorite's promise status
      addFavorite: jest.fn(),
      removeFavorite: jest.fn(),
    });

    // The component will actually determine loading from the promise status of isFavorite.
    // Let's test a scenario where the initial `isFavorite` call is still pending.
    // The component's `loadingFavoriteStatus` state should be true.
    // The button's `disabled` prop should be true.
    // And the star icon might show a default state (e.g., outline if not yet determined favorited).

    // Re-mocking isFavorite to simulate it *not* resolving immediately
    mockIsFavorite.mockReturnValue(new Promise(() => {})); // Promise that never resolves

    const { getByTestId: getByTestIdRender2 } = render(<WordHeader word={mockWord} />);
    const favoriteButtonRender2 = getByTestIdRender2('favoriteButton');

    // Expect the button to be disabled because loadingFavoriteStatus is true
    // This requires checking the TouchableOpacity's disabled prop which is not directly accessible this way easily.
    // Instead, we can test if pressing it does NOT call toggleFavorite.

    fireEvent.press(favoriteButtonRender2);
    expect(mockToggleFavorite).not.toHaveBeenCalled(); // Press should be ignored while loading

    // The star icon might be in a neutral state, let's assume it defaults to outline or a loading spinner if implemented.
    // For simplicity, it likely shows the default state until `isFavorite` resolves.
    const starIconRender2 = favoriteButtonRender2.children[0] as any;
    expect(starIconRender2.props.children).toBe('☆'); // Default outline star while loading
  });

  // Test Case 7: Error handling during toggle
  it('reverts optimistic UI update if toggleFavorite fails', async () => {
    mockIsFavorite.mockResolvedValue(false); // Start as not favorited
    mockToggleFavorite.mockRejectedValue(new Error('Toggle failed')); // Mock failure

    const { getByTestId } = render(<WordHeader word={mockWord} />);
    const favoriteButton = getByTestId('favoriteButton');

    await waitFor(() => { // Wait for initial render
      expect(getByTestId('favoriteButton').children[0].props.children).toBe('☆');
    });

    // Simulate press
    fireEvent.press(favoriteButton);

    // Wait for the toggleFavorite promise to settle (and reject)
    await waitFor(() => {
      // Expect the star to have reverted to its original state (outline)
      const starIcon = favoriteButton.children[0] as any;
      expect(starIcon.props.children).toBe('☆');
    });

    expect(mockToggleFavorite).toHaveBeenCalledTimes(1);
    expect(mockToggleFavorite).toHaveBeenCalledWith(mockWord);
  });
});
