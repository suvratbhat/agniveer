// __tests__/PinGate.test.ts
import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import * as Alert from 'react-native/Libraries/Alert/Alert';
import PinGate from '../src/components/PinGate';
import theme from '../src/theme/theme'; // Assuming theme is available for styling checks

// Mocking expo-secure-store
jest.mock('expo-secure-store', () => ({
    getItemAsync: jest.fn(),
    setItemAsync: jest.fn(),
    deleteItemAsync: jest.fn(),
}));

// Mocking Alert to spy on its calls
jest.spyOn(Alert, 'alert');

const mockSecureStore = SecureStore as jest.Mocked<typeof SecureStore>;
const PIN_STORAGE_KEY = '@agniveer:parentalPin';
const PIN_LENGTH = 4;

// Helper to simulate typing into the hidden input
const simulatePinEntry = (element: HTMLElement, pin: string) => {
    const hiddenInput = element.querySelector('input[style*="opacity: 0"]');
    if (hiddenInput) {
        fireEvent.changeText(hiddenInput, pin);
    }
};

describe('PinGate Component', () => {
    const MockChildren = () => <React.Text>Content is unlocked!</React.Text>;

    beforeEach(() => {
        jest.clearAllMocks();
        // Default mock behavior: no PIN is stored initially
        mockSecureStore.getItemAsync.mockResolvedValue(null);
        // Mocking Alert to do nothing by default, we'll check its calls specifically
        Alert.alert.mockImplementation((title, message, buttons) => {
            // Simulate button presses if needed for specific tests
            // For now, just prevent actual alerts during tests
        });
    });

    it('should render PIN setup UI if no PIN is stored', async () => {
        mockSecureStore.getItemAsync.mockResolvedValue(null);

        const { getByText, queryByText, getByPlaceholderText, queryByDisplayValue } = render(
            <PinGate><MockChildren /></PinGate>
        );

        // Should show setup title
        expect(getByText('Set Parental PIN')).toBeTruthy();
        expect(getByText('Create a 4-digit PIN to protect settings.')).toBeTruthy();

        // Should not show unlock UI elements
        expect(queryByText('Unlock')).toBeNull();
        expect(queryByText('Forgot PIN?')).toBeNull();

        // Should not render children
        expect(queryByText('Content is unlocked!')).toBeNull();
    });

    it('should allow setting a new PIN', async () => {
        mockSecureStore.getItemAsync.mockResolvedValue(null);
        mockSecureStore.setItemAsync.mockResolvedValue(undefined); // Simulate successful save

        const { getByText, queryByText, getAllByStyle } = render(
            <PinGate><MockChildren /></PinGate>
        );

        // Enter PIN to set
        const pinInput1 = queryByPlaceholderText('Enter New PIN');
        fireEvent.changeText(pinInput1, '1234');

        // Enter confirmation PIN
        const pinInput2 = queryByPlaceholderText('Confirm New PIN');
        fireEvent.changeText(pinInput2, '1234');

        // Press Set PIN button
        fireEvent.press(getByText('Set PIN'));

        // Expect success alert (mocked)
        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('Success', 'PIN set successfully!');
        });

        // Check if setItemAsync was called correctly
        expect(mockSecureStore.setItemAsync).toHaveBeenCalledWith('@agniveer:parentalPin', '1234');

        // After setting, it should revert to locked state and prompt for unlock
        expect(getByText('Parental Settings')).toBeTruthy(); // Title for unlock screen
        expect(queryByText('Set Parental PIN')).toBeNull(); // Setup UI should be gone
    });

    it('should show PIN mismatch error if confirmation PIN does not match', async () => {
        mockSecureStore.getItemAsync.mockResolvedValue(null);

        const { getByText, queryByPlaceholderText } = render(
            <PinGate><MockChildren /></PinGate>
        );

        fireEvent.changeText(queryByPlaceholderText('Enter New PIN'), '1234');
        fireEvent.changeText(queryByPlaceholderText('Confirm New PIN'), '5678'); // Mismatch
        fireEvent.press(getByText('Set PIN'));

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('PIN Mismatch', 'The PINs do not match. Please try again.');
        });
        expect(mockSecureStore.setItemAsync).not.toHaveBeenCalled();
    });

    it('should show invalid PIN length error if PIN is not 4 digits', async () => {
        mockSecureStore.getItemAsync.mockResolvedValue(null);

        const { getByText, queryByPlaceholderText } = render(
            <PinGate><MockChildren /></PinGate>
        );

        fireEvent.changeText(queryByPlaceholderText('Enter New PIN'), '123'); // Too short
        fireEvent.changeText(queryByPlaceholderText('Confirm New PIN'), '123');
        fireEvent.press(getByText('Set PIN'));

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('Invalid PIN', expect.stringContaining('Please enter a 4-digit PIN'));
        });
        expect(mockSecureStore.setItemAsync).not.toHaveBeenCalled();
    });

    it('should render PIN entry UI if a PIN is stored', async () => {
        const storedPin = '5678';
        mockSecureStore.getItemAsync.mockResolvedValue(storedPin);

        const { getByText, queryByText, getByPlaceholderText } = render(
            <PinGate><MockChildren /></PinGate>
        );

        // Should show unlock title
        expect(getByText('Parental Settings')).toBeTruthy();
        expect(getByText('Enter your 4-digit PIN to access settings.')).toBeTruthy();

        // Should not show setup UI
        expect(queryByText('Set Parental PIN')).toBeNull();

        // Should have the hidden input for typing
        expect(getByPlaceholderText('Enter New PIN')).toBeNull(); // Placeholder is for setup
        expect(queryByText('Unlock')).toBeTruthy();
        expect(queryByText('Forgot PIN?')).toBeTruthy();

        // Should not render children yet
        expect(queryByText('Content is unlocked!')).toBeNull();
    });

    it('should unlock and render children when correct PIN is entered', async () => {
        const storedPin = '5678';
        mockSecureStore.getItemAsync.mockResolvedValue(storedPin);
        mockSecureStore.setItemAsync.mockResolvedValue(undefined); // Not used in unlock flow, but good practice

        const { getByText, queryByText } = render(
            <PinGate><MockChildren /></PinGate>
        );

        // Simulate typing the correct PIN '5678' into the hidden input
        const hiddenInput = queryByPlaceholderText('Enter New PIN') || queryByPlaceholderText('Confirm New PIN'); // In unlock mode, the placeholder changes. Need to find the active one.
        // Better approach: use the visual PIN digit inputs to infer state and use the hidden input directly.
        // Since we can't directly access the hidden input's value in render, we rely on it being managed by `pinInput` state.
        // We can simulate by finding the visible PIN digit inputs and fireEvent.changeText on the actual input element.
        // The provided `PinGate` uses a single hidden input which is more testable.
        const unlockInput = screen.getByDisplayValue(''); // This is the hidden input, it's empty initially.

        fireEvent.changeText(unlockInput, '5678'); // Simulate typing into the hidden input

        // Press Unlock button
        fireEvent.press(getByText('Unlock'));

        // Wait for state update (isLocked to false)
        await waitFor(() => {
            expect(queryByText('Content is unlocked!')).toBeTruthy();
        });

        // Should render children
        expect(queryByText('Content is unlocked!')).toBeTruthy();

        // Unlock UI should be gone
        expect(queryByText('Unlock')).toBeNull();
    });

    it('should show incorrect PIN alert and clear input on wrong PIN entry', async () => {
        const storedPin = '5678';
        mockSecureStore.getItemAsync.mockResolvedValue(storedPin);

        const { getByText, queryByText, getByPlaceholderText } = render(
            <PinGate><MockChildren /></PinGate>
        );

        const unlockInput = queryByPlaceholderText('Enter New PIN'); // This is incorrect placeholder for unlock state.
        // Let's use the hidden input strategy again.
        const hiddenInput = screen.getByDisplayValue('');
        fireEvent.changeText(hiddenInput, '1111'); // Incorrect PIN

        fireEvent.press(getByText('Unlock'));

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('Incorrect PIN', 'The PIN entered is incorrect. Please try again.');
        });

        // PIN input should be cleared
        expect(hiddenInput).toHaveProp('value', '');
        // Children should not be rendered
        expect(queryByText('Content is unlocked!')).toBeNull();
    });

    it('should handle PIN reset via Forgot PIN flow', async () => {
        const storedPin = '1234';
        mockSecureStore.getItemAsync.mockResolvedValue(storedPin);
        mockSecureStore.deleteItemAsync.mockResolvedValue(undefined); // Simulate successful deletion

        const { getByText, queryByText } = render(
            <PinGate><MockChildren /></PinGate>
        );

        // Click Forgot PIN?
        fireEvent.press(getByText('Forgot PIN?'));

        // Simulate confirming the reset from the alert
        await waitFor(() => {
            // Find the 'Reset PIN' button from the mocked alert and press it
            // Alert.alert is mocked to provide buttons. We need to access them.
            // This requires a more sophisticated mock of Alert.alert if we want to test button presses.
            // For now, let's assume the prompt means we can simulate it.
            // A simpler approach for testing is to mock the specific callback passed to Alert.alert.
        });

        // Mocking Alert.alert's button press directly for simplicity:
        // Find the Reset button and call its onPress handler
        const resetHandler = (Alert.alert as jest.Mock).mock.calls.find(args => args[0] === 'Forgot PIN?')[2].find(btn => btn.style === 'destructive').onPress;
        resetHandler();

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('PIN Reset', 'Your PIN has been reset. Please set a new PIN.');
        });
        expect(mockSecureStore.deleteItemAsync).toHaveBeenCalled();

        // Should revert to PIN setup mode
        expect(getByText('Set Parental PIN')).toBeTruthy();
        expect(queryByText('Unlock')).toBeNull();
    });

    it('should handle errors during PIN reset', async () => {
        const storedPin = '1234';
        mockSecureStore.getItemAsync.mockResolvedValue(storedPin);
        mockSecureStore.deleteItemAsync.mockRejectedValue(new Error('Failed to delete PIN'));

        const { getByText, queryByText } = render(
            <PinGate><MockChildren /></PinGate>
        );

        // Simulate clicking Forgot PIN? and confirming reset
        const resetHandler = (Alert.alert as jest.Mock).mock.calls.find(args => args[0] === 'Forgot PIN?')[2].find(btn => btn.style === 'destructive').onPress;
        resetHandler();

        await waitFor(() => {
            expect(Alert.alert).toHaveBeenCalledWith('Error', 'Could not reset PIN. Please try again.');
        });
        expect(mockSecureStore.deleteItemAsync).toHaveBeenCalled();
        // Should remain in the unlock screen if reset failed
        expect(queryByText('Parental Settings')).toBeTruthy();
        expect(queryByText('Set Parental PIN')).toBeNull();
    });
});
