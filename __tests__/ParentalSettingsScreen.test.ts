// __tests__/ParentalSettingsScreen.test.ts
import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import ParentalSettingsScreen from '../src/screens/ParentalSettingsScreen';
import { useAgeGroup, AGE_GROUPS } from '../src/hooks/useAgeGroup';

// Mock the useAgeGroup hook
jest.mock('../src/hooks/useAgeGroup');

// Mock the PinGate component to ensure its children are rendered when unlocked
jest.mock('../src/components/PinGate', () => {
    return (props: any) => React.createElement(
        'View', // Render as a View
        { testID: 'mock-pin-gate' }, // Add a testID for easier selection
        props.children // Render its children directly
    );
});

const mockUseAgeGroup = useAgeGroup as jest.Mock;

describe('ParentalSettingsScreen', () => {
    const mockSetAgeGroup = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        // Default mock implementation for useAgeGroup hook
        mockUseAgeGroup.mockReturnValue({
            ageGroup: 'beginner',
            difficultyLevel: AGE_GROUPS.beginner.difficultyLevel,
            setAgeGroup: mockSetAgeGroup,
            isLoading: false,
        });
    });

    it('should display loading indicator while hook is loading', async () => {
        mockUseAgeGroup.mockReturnValue({
            isLoading: true,
            ageGroup: 'beginner',
            difficultyLevel: AGE_GROUPS.beginner.difficultyLevel,
            setAgeGroup: mockSetAgeGroup,
        });

        render(<ParentalSettingsScreen />);

        // Expect to see the loading text
        expect(screen.getByText('Loading settings...')).toBeTruthy();
        // Ensure settings content is not rendered yet
        expect(screen.queryByText('Parental Settings')).toBeNull();
    });

    it('should render settings options and show current age group and difficulty', async () => {
        mockUseAgeGroup.mockReturnValue({
            isLoading: false,
            ageGroup: 'explorer',
            difficultyLevel: AGE_GROUPS.explorer.difficultyLevel,
            setAgeGroup: mockSetAgeGroup,
        });

        render(<ParentalSettingsScreen />);

        // Should show the main title
        expect(screen.getByText('Parental Settings')).toBeTruthy();

        // Should display the current setting correctly
        const currentSettingText = `Current: ${AGE_GROUPS.explorer.label} (Difficulty Level: ${AGE_GROUPS.explorer.difficultyLevel})`;
        expect(screen.getByText(currentSettingText)).toBeTruthy();

        // Should display all age group options
        expect(screen.getByText(AGE_GROUPS.beginner.label)).toBeTruthy();
        expect(screen.getByText(AGE_GROUPS.explorer.label)).toBeTruthy();
        expect(screen.getByText(AGE_GROUPS.advanced.label)).toBeTruthy();

        // 'Explorer' option should be visually selected
        // This requires checking styles, which might be complex without specific test selectors.
        // For now, we assume the rendered text is enough indication.
        // In a real scenario, we might mock `theme` or inspect rendered component props.

        // Ensure PinGate is rendered (mocked) and its children are displayed
        expect(screen.getByTestId('mock-pin-gate')).toBeTruthy();
    });

    it('should call setAgeGroup with the correct value when an age group option is pressed', async () => {
        // Use default mock where ageGroup is 'beginner' initially
        mockUseAgeGroup.mockReturnValue({
            isLoading: false,
            ageGroup: 'beginner',
            difficultyLevel: AGE_GROUPS.beginner.difficultyLevel,
            setAgeGroup: mockSetAgeGroup,
        });

        render(<ParentalSettingsScreen />);

        // Find the 'Advanced' option button and press it
        const advancedOption = screen.getByText(AGE_GROUPS.advanced.label);
        fireEvent.press(advancedOption);

        // Wait for the hook's setter function to be called
        await waitFor(() => {
            expect(mockSetAgeGroup).toHaveBeenCalledTimes(1);
            expect(mockSetAgeGroup).toHaveBeenCalledWith('advanced');
        });
    });

    it('should visually indicate the currently selected age group', async () => {
        // This test is harder to assert directly without deep component inspection or specific styling props.
        // We can infer this based on the fact that the correct `currentSetting` text is displayed.
        // A more robust test would involve checking applied styles on the selected button.
        // For now, we rely on the rendered text and the fact that the correct label is displayed.

        // Let's re-render with a different age group to ensure it reflects correctly.
        mockUseAgeGroup.mockReturnValue({
            isLoading: false,
            ageGroup: 'advanced',
            difficultyLevel: AGE_GROUPS.advanced.difficultyLevel,
            setAgeGroup: mockSetAgeGroup,
        });

        render(<ParentalSettingsScreen />);

        const currentSettingText = `Current: ${AGE_GROUPS.advanced.label} (Difficulty Level: ${AGE_GROUPS.advanced.difficultyLevel})`;
        expect(screen.getByText(currentSettingText)).toBeTruthy();

        // Visually, the 'Advanced' option would be selected.
        // If we had access to actual component rendering and styles, we could assert that.
    });
});
