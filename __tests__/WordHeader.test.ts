// __tests__/WordHeader.test.ts

import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { Text, View, StyleSheet, PixelRatio } from 'react-native';
import WordHeader from '../src/components/WordHeader';

// Mocking react-native components and utilities
jest.mock('react-native', () => {
  const RN = jest.requireActual('react-native');
  return {
    ...RN,
    View: jest.fn(({ children }) => children), // Mock View to just render children
    Text: jest.fn(({ children, style }) => <RN.Text style={style}>{children}</RN.Text>), // Mock Text to pass styles
    StyleSheet: {
      create: jest.fn((styles) => styles), // Mock StyleSheet.create to return styles directly
    },
    PixelRatio: {
      getFontScale: jest.fn(() => 1), // Default font scale to 1 for consistent testing
    },
  };
});

describe('WordHeader', () => {
  const mockWord = 'Kite';
  const baseFontSize = 36; // Match the base font size in the component

  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();

    // Set default font scale to 1 for predictability
    (PixelRatio.getFontScale as jest.Mock).mockReturnValue(1);
  });

  it('renders the word correctly', () => {
    render(<WordHeader word={mockWord} />);
    // Expect the Text component to contain the word
    expect(screen.getByText(mockWord)).toBeTruthy();
  });

  it('applies correct styles including font size', () => {
    render(<WordHeader word={mockWord} />);

    // Find the Text component rendered by our mock Text
    const textComponent = screen.getByText(mockWord);

    // Check if the Text component received the style prop
    // Our mock Text component passes style as a prop
    expect(textComponent.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fontWeight: 'bold',
          color: '#333',
          textAlign: 'center',
          fontSize: baseFontSize, // Expect base font size when fontScale is 1
        }),
      ])
    );
  });

  it('scales font size based on PixelRatio', () => {
    const customFontScale = 1.5;
    (PixelRatio.getFontScale as jest.Mock).mockReturnValue(customFontScale);

    render(<WordHeader word={mockWord} />);

    const textComponent = screen.getByText(mockWord);
    const expectedFontSize = baseFontSize / customFontScale;

    expect(textComponent.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fontSize: expectedFontSize,
        }),
      ])
    );
  });

  it('uses default styles when no specific styles are passed', () => {
    render(<WordHeader word={mockWord} />);
    const textComponent = screen.getByText(mockWord);

    // Verify default styles are applied correctly
    expect(textComponent.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fontWeight: 'bold',
          color: '#333',
          textAlign: 'center',
          fontSize: baseFontSize,
        }),
      ])
    );
  });
});
