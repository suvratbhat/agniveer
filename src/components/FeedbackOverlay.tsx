
// src/components/FeedbackOverlay.tsx
import React from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import LottieView from 'lottie-react-native'; // Assuming Lottie is installed and available
import theme from '../theme/theme'; // Assuming theme is available

interface FeedbackOverlayProps {
  targetWord: string;
  userTranscript: string;
  isCorrect: boolean;
  onRetry: () => void;
  onClose: () => void;
  animationSource: any; // Expecting Lottie animation JSON or reference
  // Optional: prop for highlighting specific syllables
  syllableToHighlight?: string | null;
}

const FeedbackOverlay: React.FC<FeedbackOverlayProps> = ({
  targetWord,
  userTranscript,
  isCorrect,
  onRetry,
  onClose,
  animationSource,
  syllableToHighlight,
}) => {
  return (
    <Modal
      animationType="slide" // Or "fade", "none"
      transparent={true}
      visible={true} // This modal should be controlled by its parent screen's state
      onRequestClose={onClose} // For Android back button
    >
      <View style={styles.centeredView}>
        <View style={styles.modalView}>
          {isCorrect ? (
            <>
              <LottieView
                source={animationSource}
                autoPlay
                loop={false} // Play animation once
                style={styles.animation}
              />
              <Text style={styles.successText}>Great job!</Text>
              <Text style={styles.encouragementText}>You pronounced "{targetWord}" perfectly!</Text>
            </>
          ) : (
            <>
              <Text style={styles.incorrectText}>Oops!</Text>
              <Text style={styles.feedbackText}>
                You said: <Text style={styles.transcriptText}>{userTranscript}</Text>
              </Text>
              <Text style={styles.feedbackText}>
                Try saying: <Text style={styles.targetWordText}>{targetWord}</Text>
              </Text>
              {syllableToHighlight && (
                <Text style={styles.feedbackText}>
                  Focus on the <Text style={styles.highlightedSyllable}>{syllableToHighlight}</Text> part.
                </Text>
              )}
            </>
          )}

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.retryButton]}
              onPress={onRetry}
            >
              <Text style={styles.buttonText}>Retry</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.closeButton]}
              onPress={onClose}
            >
              <Text style={styles.buttonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)', // Semi-transparent background
  },
  modalView: {
    margin: 20,
    backgroundColor: theme.colors.white,
    borderRadius: 20,
    padding: 35,
    alignItems: 'center',
    shadowColor: theme.colors.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    width: '90%',
    maxWidth: 400,
  },
  animation: {
    width: 100, // Adjust size as needed
    height: 100,
    marginBottom: theme.spacing.md,
  },
  successText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.success, // Assuming success color exists in theme
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  encouragementText: {
    fontSize: 18,
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
  },
  incorrectText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.danger, // Assuming danger color exists in theme
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  feedbackText: {
    fontSize: 18,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
    textAlign: 'center',
  },
  transcriptText: {
    fontWeight: 'bold',
    color: theme.colors.warning, // Highlight user's input
  },
  targetWordText: {
    fontWeight: 'bold',
    color: theme.colors.primary, // Highlight target word
  },
  highlightedSyllable: {
    fontWeight: 'bold',
    color: theme.colors.accent, // Another accent color for emphasis
    textDecorationLine: 'underline',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: theme.spacing.xl,
  },
  button: {
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 25,
    elevation: 2,
    minWidth: 100,
  },
  retryButton: {
    backgroundColor: theme.colors.primary,
  },
  closeButton: {
    backgroundColor: theme.colors.textMuted,
  },
  buttonText: {
    color: theme.colors.white,
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 16,
  },
});

export default FeedbackOverlay;
