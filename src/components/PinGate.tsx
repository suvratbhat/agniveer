// src/components/PinGate.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import theme from '../theme/theme'; // Assuming theme is available

const PIN_STORAGE_KEY = '@agniveer:parentalPin';
const PIN_LENGTH = 4;

interface PinGateProps {
    children: React.ReactNode;
    // Optional: A prop to control if the gate is initially locked (e.g., if PIN not set)
    // For now, we assume it's locked if no PIN is set or the PIN is incorrect.
}

const PinGate: React.FC<PinGateProps> = ({ children }) => {
    const [isLocked, setIsLocked] = useState(true);
    const [pinInput, setPinInput] = useState('');
    const [isSettingPin, setIsSettingPin] = useState(false);
    const [pinToSet, setPinToSet] = useState('');
    const [confirmPinToSet, setConfirmPinToSet] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    // Function to check if a PIN is stored and if the input matches
    const validatePin = useCallback(async (enteredPin: string): Promise<boolean> => {
        try {
            const storedPin = await SecureStore.getItemAsync(PIN_STORAGE_KEY);
            if (!storedPin) {
                // No PIN set yet, so technically unlocked for setting PIN, but locked for access
                return false; // Or handle as initial setup state
            }
            return enteredPin === storedPin;
        } catch (error) {
            console.error('Error validating PIN:', error);
            Alert.alert('Error', 'Could not validate PIN. Please try again.');
            return false;
        }
    }, []);

    // Load PIN status on component mount
    useEffect(() => {
        const checkPinStatus = async () => {
            setIsLoading(true);
            try {
                const storedPin = await SecureStore.getItemAsync(PIN_STORAGE_KEY);
                if (storedPin) {
                    // PIN is set, so it's initially locked until entered correctly
                    setIsLocked(true);
                } else {
                    // No PIN set, user needs to set one. Treat as locked access, but allow setting.
                    setIsLocked(true); // Still locked for access
                    setIsSettingPin(true); // Prompt to set PIN
                }
            } catch (error) {
                console.error('Error checking PIN status:', error);
                Alert.alert('Error', 'Could not check PIN status.');
                setIsLocked(true); // Assume locked on error
            } finally {
                setIsLoading(false);
            }
        };
        checkPinStatus();
    }, []);

    const handlePinInputChange = (text: string) => {
        // Only allow digits and limit to PIN_LENGTH
        const numericText = text.replace(/[^0-9]/g, '');
        if (numericText.length <= PIN_LENGTH) {
            setPinInput(numericText);
        }
    };

    const handleUnlock = async () => {
        if (pinInput.length !== PIN_LENGTH) {
            Alert.alert('Invalid PIN', `Please enter a ${PIN_LENGTH}-digit PIN.`);
            return;
        }
        const isValid = await validatePin(pinInput);
        if (isValid) {
            setIsLocked(false);
            setPinInput(''); // Clear input after successful unlock
        } else {
            Alert.alert('Incorrect PIN', 'The PIN entered is incorrect. Please try again.');
            setPinInput(''); // Clear input on incorrect PIN
        }
    };

    const handlePinToSetChange = (text: string) => {
        const numericText = text.replace(/[^0-9]/g, '');
        if (numericText.length <= PIN_LENGTH) {
            setPinToSet(numericText);
        }
    };

    const handleConfirmPinToSetChange = (text: string) => {
        const numericText = text.replace(/[^0-9]/g, '');
        if (numericText.length <= PIN_LENGTH) {
            setConfirmPinToSet(numericText);
        }
    };

    const handleSetPin = async () => {
        if (pinToSet.length !== PIN_LENGTH || confirmPinToSet.length !== PIN_LENGTH) {
            Alert.alert('Invalid PIN', `Please enter a ${PIN_LENGTH}-digit PIN for both fields.`);
            return;
        }
        if (pinToSet !== confirmPinToSet) {
            Alert.alert('PIN Mismatch', 'The PINs do not match. Please try again.');
            return;
        }

        try {
            await SecureStore.setItemAsync(PIN_STORAGE_KEY, pinToSet);
            Alert.alert('Success', 'PIN set successfully!');
            setIsSettingPin(false); // Exit setting mode
            setIsLocked(true); // Lock access until correct PIN is entered
            setPinToSet('');
            setConfirmPinToSet('');
        } catch (error) {
            console.error('Error setting PIN:', error);
            Alert.alert('Error', 'Could not set PIN. Please try again.');
        }
    };

    const handleForgotPin = () => {
        Alert.alert(
            'Forgot PIN?',
            'To reset your PIN, you will need to clear app data or reinstall the app. This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Reset PIN', style: 'destructive', onPress: handleResetPin },
            ]
        );
    };

    const handleResetPin = async () => {
        try {
            await SecureStore.deleteItemAsync(PIN_STORAGE_KEY);
            Alert.alert('PIN Reset', 'Your PIN has been reset. Please set a new PIN.');
            setIsSettingPin(true); // Go back to setting PIN
            setIsLocked(true); // Ensure it's locked
        } catch (error) {
            console.error('Error resetting PIN:', error);
            Alert.alert('Error', 'Could not reset PIN. Please try again.');
        }
    };

    // Render function for PIN input
    const renderPinInput = () => (
        <View style={styles.container}>
            <Text style={styles.title}>Parental Settings</Text>
            <Text style={styles.subtitle}>Enter your 4-digit PIN to access settings.</Text>

            <View style={styles.pinInputContainer}>
                {[...Array(PIN_LENGTH)].map((_, index) => (
                    <TextInput
                        key={index}
                        style={[
                            styles.pinDigitInput,
                            pinInput.length > index ? styles.pinDigitFilled : styles.pinDigitEmpty,
                        ]}
                        value={pinInput[index] || ''}
                        editable={false} // Display only, input managed by combined value
                        selectTextOnFocus={false}
                    />
                ))}
            </View>

            <TextInput
                style={styles.hiddenInput} // Hidden input to capture keyboard entry
                keyboardType="numeric"
                maxLength={PIN_LENGTH}
                value={pinInput}
                onChangeText={handlePinInputChange}
                autoFocus={true} // Auto focus on the input
                secureTextEntry // Mask input
            />

            <TouchableOpacity onPress={handleUnlock} style={styles.unlockButton}>
                <Text style={styles.unlockButtonText}>Unlock</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleForgotPin} style={styles.forgotPinButton}>
                <Text style={styles.forgotPinButtonText}>Forgot PIN?</Text>
            </TouchableOpacity>
        </View>
    );

    // Render function for PIN setting
    const renderPinSetup = () => (
        <View style={styles.container}>
            <Text style={styles.title}>Set Parental PIN</Text>
            <Text style={styles.subtitle}>Create a 4-digit PIN to protect settings.</Text>

            <View style={styles.pinInputContainer}>
                {[...Array(PIN_LENGTH)].map((_, index) => (
                    <TextInput
                        key={`set-${index}`}
                        style={[
                            styles.pinDigitInput,
                            pinToSet.length > index ? styles.pinDigitFilled : styles.pinDigitEmpty,
                        ]}
                        value={pinToSet[index] || ''}
                        editable={false}
                        selectTextOnFocus={false}
                    />
                ))}
            </View>
            <TextInput
                style={styles.hiddenInput}
                keyboardType="numeric"
                maxLength={PIN_LENGTH}
                value={pinToSet}
                onChangeText={handlePinToSetChange}
                autoFocus={true}
                placeholder="Enter New PIN"
                secureTextEntry
            />

            <Text style={styles.subtitle}>Confirm PIN:</Text>
            <View style={styles.pinInputContainer}>
                {[...Array(PIN_LENGTH)].map((_, index) => (
                    <TextInput
                        key={`confirm-${index}`}
                        style={[
                            styles.pinDigitInput,
                            confirmPinToSet.length > index ? styles.pinDigitFilled : styles.pinDigitEmpty,
                        ]}
                        value={confirmPinToSet[index] || ''}
                        editable={false}
                        selectTextOnFocus={false}
                    />
                ))}
            </View>
            <TextInput
                style={styles.hiddenInput}
                keyboardType="numeric"
                maxLength={PIN_LENGTH}
                value={confirmPinToSet}
                onChangeText={handleConfirmPinToSetChange}
                placeholder="Confirm New PIN"
                secureTextEntry
            />

            <TouchableOpacity onPress={handleSetPin} style={styles.unlockButton}>
                <Text style={styles.unlockButtonText}>Set PIN</Text>
            </TouchableOpacity>
        </View>
    );

    if (isLoading) {
        // Display a loading indicator or simple text while checking PIN status
        return (
            <View style={[styles.container, styles.centered]}>
                <Text>Loading PIN status...</Text>
            </View>
        );
    }

    if (isSettingPin) {
        return renderPinSetup();
    }

    if (!isLocked) {
        return <View style={styles.container}>{children}</View>;
    }

    return renderPinInput();
};

// Basic styling, adjust with theme properties as needed
const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: theme.spacing.md,
        backgroundColor: theme.colors.background, // Use theme background
    },
    centered: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        marginBottom: theme.spacing.sm,
        color: theme.colors.primary, // Use theme primary color
    },
    subtitle: {
        fontSize: 16,
        color: theme.colors.textMuted, // Use theme muted text color
        marginBottom: theme.spacing.lg,
        textAlign: 'center',
    },
    pinInputContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '70%',
        marginBottom: theme.spacing.md,
    },
    pinDigitInput: {
        width: 40,
        height: 50,
        borderRadius: 8,
        borderWidth: 2,
        fontSize: 24,
        textAlign: 'center',
        marginHorizontal: 4,
    },
    pinDigitEmpty: {
        borderColor: theme.colors.textMuted,
        backgroundColor: theme.colors.white,
    },
    pinDigitFilled: {
        borderColor: theme.colors.primary,
        backgroundColor: theme.colors.accent, // Slightly different color for filled
        color: theme.colors.white, // Text color for filled digits
    },
    hiddenInput: {
        position: 'absolute',
        width: 1,
        height: 1,
        opacity: 0,
        backgroundColor: 'transparent',
    },
    unlockButton: {
        backgroundColor: theme.colors.primary,
        paddingVertical: theme.spacing.md,
        paddingHorizontal: theme.spacing.xl,
        borderRadius: 10,
        marginTop: theme.spacing.md,
        width: '80%',
        alignItems: 'center',
    },
    unlockButtonText: {
        color: theme.colors.white,
        fontSize: 18,
        fontWeight: 'bold',
    },
    forgotPinButton: {
        marginTop: theme.spacing.sm,
        padding: theme.spacing.sm,
    },
    forgotPinButtonText: {
        color: theme.colors.danger, // Assuming a danger color for destructive actions
        fontSize: 14,
        textDecorationLine: 'underline',
    },
});

export default PinGate;
