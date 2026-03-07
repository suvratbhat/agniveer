// __tests__/ExampleCard.test.ts

import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { Text, View, StyleSheet, PixelRatio, Linking } from 'react-native';
import ExampleCard from '../src/components/ExampleCard';

// Mocking react-native components and utilities
jest.mock('react-native', () => {
  const RN = jest.requireActual('react-native');
  return {
    ...RN,
    View: jest.fn(({ children }) => <RN.View>{children}</RN.View>), // Mock View to render children
    Text: jest.fn(({ children, style }) => {
      // Mock Text to preserve styles and children
      return <RN.Text style={style}>{children}</RN.Text>;
    }),
    StyleSheet: {
      create: jest.fn((styles) => styles), // Mock StyleSheet.create to return styles directly
    },
    PixelRatio: {
      getFontScale: jest.fn(() => 1), // Default font scale to 1 for consistent testing
    },
    Linking: { // Mock Linking
      canOpenURL: jest.fn(() => Promise.resolve(false)), // Default to not supported
      openURL: jest.fn(),
    },
  };
});

describe('ExampleCard', () => {
  const mockSentence = 'The quick brown fox jumps over the lazy dog.';
  const mockHighlightWord = 'fox';
  const baseFontSize = 18; // Match the base font size in the component

  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();

    // Set default font scale to 1 for predictability
    (PixelRatio.getFontScale as jest.Mock).mockReturnValue(1);
    // Default mockLinking behavior
    (Linking.canOpenURL as jest.Mock).mockResolvedValue(false);
    (Linking.openURL as jest.Mock).mockResolvedValue(undefined);
  });

  it('renders the sentence correctly without highlighting if highlightWord is not provided', () => {
    render(<ExampleCard sentence={mockSentence} />);

    // Expect the Text component to contain the full sentence
    expect(screen.getByText(mockSentence)).toBeTruthy();
    // Ensure no highlighted word styling is applied
    expect(screen.queryByText(mockHighlightWord)).toBeNull(); // Should not find it as a separate element
  });

  it('renders the sentence correctly without highlighting if highlightWord is not in the sentence', () => {
    const sentenceWithoutHighlight = 'This is another sentence.';
    render(<ExampleCard sentence={sentenceWithoutHighlight} highlightWord={mockHighlightWord} />);

    expect(screen.getByText(sentenceWithoutHighlight)).toBeTruthy();
    expect(screen.queryByText(mockHighlightWord)).toBeNull();
  });

  it('renders the sentence with the highlight word correctly', () => {
    render(<ExampleCard sentence={mockSentence} highlightWord={mockHighlightWord} />);

    // Check for the parts of the sentence
    expect(screen.getByText('The quick brown ')).toBeTruthy();
    expect(screen.getByText(' jumps over the lazy dog.')).toBeTruthy();
    // Check for the highlighted word specifically
    expect(screen.getByText(mockHighlightWord)).toBeTruthy();

    // Verify that the highlighted word has the correct style
    const highlightedText = screen.getByText(mockHighlightWord);
    expect(highlightedText.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fontWeight: 'bold',
          color: '#007AFF',
          fontSize: baseFontSize, // Font size should be scaled
        }),
      ])
    );
  });

  it('scales font size based on PixelRatio', () => {
    const customFontScale = 2.0;
    (PixelRatio.getFontScale as jest.Mock).mockReturnValue(customFontScale);

    render(<ExampleCard sentence={mockSentence} highlightWord={mockHighlightWord} />);

    const expectedFontSize = baseFontSize / customFontScale;

    // Check font size for normal text parts
    expect(screen.getByText('The quick brown ').props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fontSize: expectedFontSize,
        }),
      ])
    );

    // Check font size for the highlighted word
    expect(screen.getByText(mockHighlightWord).props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fontSize: expectedFontSize,
        }),
      ])
    );
  });

  it('does not attempt to open URL if no links are present', async () => {
    render(<ExampleCard sentence={mockSentence} highlightWord={mockHighlightWord} />);

    // Ensure Linking methods were not called
    expect(Linking.canOpenURL).not.toHaveBeenCalled();
    expect(Linking.openURL).not.toHaveBeenCalled();
  });

  // Note: Testing actual URL opening would require more complex mocking of Linking.
  // The current test focuses on the component's logic *not* calling openURL for plain text.
});
