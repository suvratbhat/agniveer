// src/components/MicButton.tsx
import React from 'react';
import { TouchableOpacity, StyleSheet, GestureResponderEvent } from 'react-native';
import { Ionicons } from '@expo/vector-icons'; // Assuming this is used in the project
import theme from '../theme/theme'; // Assuming theme is available

interface MicButtonProps {
  onPress: (event: GestureResponderEvent) => void;
  isRecording: boolean;
  isProcessing: boolean;
  disabled?: boolean;
}

const MicButton: React.FC<MicButtonProps> = ({ onPress, isRecording, isProcessing, disabled }) => {
  const buttonStyle = [
    styles.button,
    isRecording ? styles.recording : {},
    isProcessing ? styles.processing : {},
    disabled ? styles.disabled : {},
  ];

  const iconName = isRecording ? 'mic' : 'mic-outline';
  const iconColor = disabled ? theme.colors.textMuted : (isRecording ? theme.colors.white : theme.colors.primary);
  const iconSize = 30;

  return (
    <TouchableOpacity
      style={buttonStyle}
      onPress={onPress}
      disabled={disabled || isProcessing} // Disable if processing or explicitly disabled
      activeOpacity={0.7}
    >
      <Ionicons name={iconName} size={iconSize} color={iconColor} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: theme.colors.white, // Default background
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5, // Shadow for Android
    shadowColor: theme.colors.black, // Shadow for iOS
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    borderWidth: 3,
    borderColor: theme.colors.primary, // Default border
  },
  recording: {
    backgroundColor: theme.colors.danger, // Red when recording
    borderColor: theme.colors.dangerDark,
  },
  processing: {
    backgroundColor: theme.colors.warning, // Orange/Yellow when processing
    borderColor: theme.colors.warningDark,
  },
  disabled: {
    backgroundColor: theme.colors.disabled,
    borderColor: theme.colors.disabledDark,
    opacity: 0.6,
  },
});

export default MicButton;
