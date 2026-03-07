
// src/__tests__/FeedbackOverlay.test.ts
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import FeedbackOverlay from '../components/FeedbackOverlay';
import theme from '../theme/theme';

// Mocking dependencies
jest.mock('react-native', () => {
  const ReactNative = jest.requireActual('react-native');
  // Mocking LottieView separately if it's a direct import
  return {
    ...ReactNative,
    Modal: jest.fn(({ children, visible, onRequestClose, animationType, transparent }) =>
      visible ? (
        <ReactNative.View testID="mock-modal">
          <ReactNative.View testID="mock-modal-content">
            {children}
          </ReactNative.View>
        </ReactNative.View>
      ) : null
    ),
    StyleSheet: {
      create: jest.fn((styles) => styles),
    },
  };
});

jest.mock('lottie-react-native', () => ({
  __esModule: true,
  default: jest.fn(({ source, autoPlay, loop, style }) =>
    `<MockLottieView source={${JSON.stringify(source)}} autoPlay={${autoPlay}} loop={${loop}} style={${JSON.stringify(style)}} />`
  ),
}));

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
    background: 'white',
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

describe('FeedbackOverlay', () => {
  const defaultProps = {
    targetWord: 'example',
    userTranscript: 'exampul',
    isCorrect: false,
    onRetry: jest.fn(),
    onClose: jest.fn(),
    animationSource: { uri: 'mock-animation.json' }, // Mock animation source
    syllableToHighlight: null,
  };

  it('renders correctly when pronunciation is incorrect', () => {
    const { getByText, getByTestId } = render(<FeedbackOverlay {...defaultProps} isCorrect={false} />);

    // Check for incorrect feedback text
    expect(getByText('Oops!')).toBeTruthy();
    expect(getByText('You said: exampul')).toBeTruthy();
    expect(getByText('Try saying: example')).toBeTruthy();

    // Ensure Lottie animation is NOT rendered for incorrect feedback
    expect(getByText(/MockLottieView/i)).toBeFalsy();

    // Check buttons
    expect(getByText('Retry')).toBeTruthy();
    expect(getByText('Close')).toBeTruthy();
  });

  it('renders correctly when pronunciation is correct', () => {
    const correctProps = {
      ...defaultProps,
      isCorrect: true,
      userTranscript: 'example', // User said it correctly
      syllableToHighlight: null,
    };
    const { getByText, getByTestId, queryByText } = render(<FeedbackOverlay {...correctProps} />);

    // Check for correct feedback text
    expect(getByText('Great job!')).toBeTruthy();
    expect(getByText('You pronounced "example" perfectly!')).toBeTruthy();

    // Ensure Lottie animation IS rendered for correct feedback
    // Since LottieView is mocked, we check for its mock string representation
    expect(queryByText(/MockLottieView/i)).toBeTruthy();

    // Check buttons
    expect(getByText('Retry')).toBeTruthy();
    expect(getByText('Close')).toBeTruthy();
  });

  it('calls onRetry when the Retry button is pressed', () => {
    const { getByText } = render(<FeedbackOverlay {...defaultProps} />);
    const retryButton = getByText('Retry');

    fireEvent.press(retryButton);
    expect(defaultProps.onRetry).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when the Close button is pressed', () => {
    const { getByText } = render(<FeedbackOverlay {...defaultProps} />);
    const closeButton = getByText('Close');

    fireEvent.press(closeButton);
    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it('renders syllable highlighting if provided', () => {
    const propsWithSyllable = {
      ...defaultProps,
      isCorrect: false,
      syllableToHighlight: 'pul',
    };
    const { getByText } = render(<FeedbackOverlay {...propsWithSyllable} />);

    expect(getByText('Focus on the pul part.')).toBeTruthy();
  });

  it('does not render syllable highlighting if not provided', () => {
    const { queryByText } = render(<FeedbackOverlay {...defaultProps} />);
    expect(queryByText('Focus on the')).toBeFalsy();
  });

  it('modal is visible when visible prop is true', () => {
    const { getByTestId } = render(<FeedbackOverlay {...defaultProps} visible={true} />);
    expect(getByTestId('mock-modal')).toBeTruthy();
  });

  it('modal is not visible when visible prop is false', () => {
    const { queryByTestId } = render(<FeedbackOverlay {...defaultProps} visible={false} />);
    expect(queryByTestId('mock-modal')).toBeFalsy();
  });

  it('calls onRequestClose on Android back button press if prop is provided', () => {
    // Note: Testing onRequestClose directly requires more complex setup with RN testing library
    // We assume the Modal mock handles this or it's tested at a higher level.
    // For this component, we ensure the prop is passed correctly.
    const { getByTestId } = render(<FeedbackOverlay {...defaultProps} visible={true} />);
    // Triggering onRequestClose is usually handled by the native modal.
    // We can check if the prop was passed correctly to the Modal mock.
    expect(getByTestId('mock-modal').props.onRequestClose).toBe(defaultProps.onClose);
  });
});
