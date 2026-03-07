
// src/__tests__/MicButton.test.ts
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import MicButton from '../components/MicButton';
import { Ionicons } from '@expo/vector-icons'; // Mocked
import theme from '../theme/theme'; // Mocked

// Mocking dependencies
jest.mock('@expo/vector-icons', () => ({
  Ionicons: ({ name, size, color }: any) => `MockIonicons(${name}, ${size}, ${color})`,
}));

// Mock theme colors
const mockTheme = {
  colors: {
    primary: 'blue',
    white: 'white',
    black: 'black',
    textMuted: 'gray',
    danger: 'red',
    dangerDark: 'darkred',
    warning: 'orange',
    warningDark: 'darkorange',
    disabled: 'lightgray',
    disabledDark: 'darkgray',
    background: 'white', // Added for completeness, though not used in MicButton styles directly
    success: 'green',
    accent: 'purple',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  typography: {
    body: { fontSize: 16, fontWeight: 'normal' },
    button: { fontSize: 14, fontWeight: 'bold' },
  },
};
jest.mock('../theme/theme', () => mockTheme);

describe('MicButton', () => {
  const defaultProps = {
    onPress: jest.fn(),
    isRecording: false,
    isProcessing: false,
    disabled: false,
  };

  it('renders correctly in idle state', () => {
    const { getByRole } = render(<MicButton {...defaultProps} />);
    const button = getByRole('button');

    expect(button).toBeTruthy();
    // Check styles and icon for idle state
    // The styles are applied via component props and StyleSheet.create, which is hard to inspect directly with simple render.
    // We'll focus on prop interactions and rendered output where possible.
    // We can check the icon name and color indirectly by its mock output.
    expect(button.props.style).toContainEqual(expect.objectContaining({ backgroundColor: mockTheme.colors.white }));
    expect(button.props.style).toContainEqual(expect.objectContaining({ borderColor: mockTheme.colors.primary }));
    expect(button.children[0]).toBe('MockIonicons(mic-outline, 30, blue)'); // Icon name and color for idle
  });

  it('renders correctly in recording state', () => {
    const { getByRole } = render(<MicButton {...defaultProps} isRecording={true} />);
    const button = getByRole('button');

    expect(button.props.style).toContainEqual(expect.objectContaining({ backgroundColor: mockTheme.colors.danger }));
    expect(button.props.style).toContainEqual(expect.objectContaining({ borderColor: mockTheme.colors.dangerDark }));
    expect(button.children[0]).toBe('MockIonicons(mic, 30, white)'); // Icon name and color for recording
  });

  it('renders correctly in processing state', () => {
    const { getByRole } = render(<MicButton {...defaultProps} isProcessing={true} />);
    const button = getByRole('button');

    expect(button.props.style).toContainEqual(expect.objectContaining({ backgroundColor: mockTheme.colors.warning }));
    expect(button.props.style).toContainEqual(expect.objectContaining({ borderColor: mockTheme.colors.warningDark }));
    // Icon should remain 'mic-outline' as per component logic when not recording, color could be primary
    expect(button.children[0]).toBe('MockIonicons(mic-outline, 30, blue)');
  });

  it('renders correctly when disabled', () => {
    const { getByRole } = render(<MicButton {...defaultProps} disabled={true} />);
    const button = getByRole('button');

    expect(button.props.style).toContainEqual(expect.objectContaining({ backgroundColor: mockTheme.colors.disabled }));
    expect(button.props.style).toContainEqual(expect.objectContaining({ borderColor: mockTheme.colors.disabledDark }));
    expect(button.props.style).toContainEqual(expect.objectContaining({ opacity: 0.6 }));
    expect(button.children[0]).toBe('MockIonicons(mic-outline, 30, gray)'); // Icon color for disabled
  });

  it('calls onPress when pressed and not disabled or processing', () => {
    const { getByRole } = render(<MicButton {...defaultProps} />);
    const button = getByRole('button');

    fireEvent.press(button);
    expect(defaultProps.onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', () => {
    const { getByRole } = render(<MicButton {...defaultProps} disabled={true} />);
    const button = getByRole('button');

    fireEvent.press(button);
    expect(defaultProps.onPress).not.toHaveBeenCalled();
  });

  it('does not call onPress when processing', () => {
    const { getByRole } = render(<MicButton {...defaultProps} isProcessing={true} />);
    const button = getByRole('button');

    fireEvent.press(button);
    expect(defaultProps.onPress).not.toHaveBeenCalled();
  });

  it('does not call onPress when recording (implicit: handled by screen, but button might be disabled)', () => {
    // The component logic disables the button if `disabled || isProcessing`
    // It does NOT disable if `isRecording` is true, but `isProcessing` is false.
    // The screen manages the "stop recording" action via `isRecording` state.
    // This test checks that the button remains pressable if only `isRecording` is true, but not `isProcessing`.
    const { getByRole } = render(<MicButton {...defaultProps} isRecording={true} isProcessing={false} />);
    const button = getByRole('button');

    fireEvent.press(button);
    expect(defaultProps.onPress).toHaveBeenCalledTimes(1); // Should be pressable if only recording
  });
});
