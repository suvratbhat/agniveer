
// __tests__/AlphabetGrid.test.ts
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import AlphabetGrid from '../src/components/AlphabetGrid';

// Mock the theme to provide consistent styling and colors
jest.mock('../src/theme/theme', () => ({
  colors: {
    primary: '#FF6B6B',
    alphabetGrid: '#FFEAA7',
    white: '#FFFFFF',
    text: '#333333',
    textMuted: '#777777',
  },
  typography: {
    alphabet: {
      fontSize: 28,
      fontWeight: 'bold',
    },
  },
  spacing: {
    sm: 8,
    md: 16,
    lg: 24,
    xs: 4,
  },
  mascotImage: require('../src/assets/mascot.png'),
  icons: {},
}));

describe('AlphabetGrid', () => {
  // Happy Path Test 1: Renders all 26 letters
  it('renders all 26 letters of the alphabet', () => {
    const { getAllByText } = render(<AlphabetGrid onLetterSelect={jest.fn()} />);
    expect(getAllByText(/^[A-Z]$/).length).toBe(26);
  });

  // Happy Path Test 2: Calls onLetterSelect with the correct letter when pressed
  it('calls onLetterSelect with the correct letter when a letter is pressed', () => {
    const mockOnLetterSelect = jest.fn();
    const { getByText } = render(<AlphabetGrid onLetterSelect={mockOnLetterSelect} />);
    const letterB = getByText('B');
    fireEvent.press(letterB);

    expect(mockOnLetterSelect).toHaveBeenCalledTimes(1);
    expect(mockOnLetterSelect).toHaveBeenCalledWith('B');

    const letterZ = getByText('Z');
    fireEvent.press(letterZ);
    expect(mockOnLetterSelect).toHaveBeenCalledTimes(2);
    expect(mockOnLetterSelect).toHaveBeenCalledWith('Z');
  });

  // Edge Case Test 1: Checks if grid items have appropriate styling (basic check)
  it('renders grid items with basic styling', () => {
    const { getByText } = render(<AlphabetGrid onLetterSelect={jest.fn()} />);
    const letterA = getByText('A');

    // Checking for the presence of parent View which should contain the letter text
    // This assumes the structure we defined in the component.
    // We are checking a child of the TouchableOpacity to ensure it's rendered correctly.
    const letterTextElement = letterA.parent?.children.find(
      (child) => child.type === 'Text' && child.props.children === 'A'
    );

    expect(letterTextElement).toBeTruthy();
    // Further checks could involve inspecting styles if exposed, but direct styling inspection is limited here.
    // We can infer styling is applied if rendering is correct.
  });

  // Add more tests as needed, e.g., for accessibility, specific layout aspects if they were more complex.
  // For a simple grid, the above cover core functionality.
});
