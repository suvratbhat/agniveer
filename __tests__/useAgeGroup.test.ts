// __tests__/useAgeGroup.test.ts
import { renderHook, act } from '@testing-library/react-hooks';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAgeGroup, AGE_GROUPS } from '../src/hooks/useAgeGroup';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
}));

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

describe('useAgeGroup Hook', () => {
    const ASYNC_STORAGE_KEY = '@agniveer:ageGroup';

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('should return default age group and difficulty on initial load if no value is stored', async () => {
        mockAsyncStorage.getItem.mockResolvedValue(null); // No stored value

        const { result, waitForNextUpdate } = renderHook(() => useAgeGroup());

        // Initially, it should be loading
        expect(result.current.isLoading).toBe(true);

        // Wait for the effect to complete
        await waitForNextUpdate();

        // After loading, it should have the default 'beginner' age group and level 1
        expect(result.current.isLoading).toBe(false);
        expect(result.current.ageGroup).toBe('beginner');
        expect(result.current.difficultyLevel).toBe(AGE_GROUPS.beginner.difficultyLevel);

        // Should have attempted to set the default value
        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(ASYNC_STORAGE_KEY, 'beginner');
    });

    it('should load and return the stored age group and its difficulty', async () => {
        const storedAgeGroup = 'explorer';
        mockAsyncStorage.getItem.mockResolvedValue(storedAgeGroup); // Simulate stored value

        const { result, waitForNextUpdate } = renderHook(() => useAgeGroup());

        expect(result.current.isLoading).toBe(true);

        await waitForNextUpdate();

        expect(result.current.isLoading).toBe(false);
        expect(result.current.ageGroup).toBe(storedAgeGroup);
        expect(result.current.difficultyLevel).toBe(AGE_GROUPS[storedAgeGroup as 'explorer'].difficultyLevel);

        // Should not have tried to set a default if a value was found
        expect(mockAsyncStorage.setItem).not.toHaveBeenCalled();
    });

    it('should handle AsyncStorage errors during retrieval gracefully', async () => {
        const errorMessage = 'Failed to get item';
        mockAsyncStorage.getItem.mockRejectedValue(new Error(errorMessage)); // Simulate error

        const { result, waitForNextUpdate } = renderHook(() => useAgeGroup());

        expect(result.current.isLoading).toBe(true);

        await waitForNextUpdate();

        // On error, it should default to 'beginner' and be not loading
        expect(result.current.isLoading).toBe(false);
        expect(result.current.ageGroup).toBe('beginner');
        expect(result.current.difficultyLevel).toBe(AGE_GROUPS.beginner.difficultyLevel);

        // It should still attempt to set the default value
        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(ASYNC_STORAGE_KEY, 'beginner');
        // Console error would be logged for the AsyncStorage error
    });

    it('should update age group and store it in AsyncStorage when setAgeGroup is called', async () => {
        mockAsyncStorage.getItem.mockResolvedValue(null); // Start with no stored value
        const { result, waitForNextUpdate } = renderHook(() => useAgeGroup());
        await waitForNextUpdate(); // Wait for initial load

        const newAgeGroup: 'advanced' = 'advanced';
        const expectedDifficulty = AGE_GROUPS[newAgeGroup].difficultyLevel;

        // Use act to wrap state updates
        await act(async () => {
            await result.current.setAgeGroup(newAgeGroup);
        });

        // Check state update
        expect(result.current.ageGroup).toBe(newAgeGroup);
        expect(result.current.difficultyLevel).toBe(expectedDifficulty);

        // Check if AsyncStorage was called to save the new value
        expect(mockAsyncStorage.setItem).toHaveBeenCalledTimes(2); // Once for default, once for new value
        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(ASYNC_STORAGE_KEY, newAgeGroup);
    });

    it('should handle AsyncStorage errors when setting age group', async () => {
        mockAsyncStorage.getItem.mockResolvedValue(null);
        mockAsyncStorage.setItem.mockRejectedValue(new Error('Failed to set item')); // Simulate error

        const { result, waitForNextUpdate } = renderHook(() => useAgeGroup());
        await waitForNextUpdate(); // Wait for initial load

        const newAgeGroup: 'advanced' = 'advanced';

        // Use act to wrap state updates
        await act(async () => {
            await result.current.setAgeGroup(newAgeGroup);
        });

        // State should not have updated if setItem failed, but it would have tried.
        // For this hook implementation, it tries to set state even if async fails.
        // A more robust implementation might not update state on async failure or rollback.
        // Based on current implementation:
        expect(result.current.ageGroup).toBe(newAgeGroup); // State is updated immediately after async call is initiated
        expect(result.current.difficultyLevel).toBe(AGE_GROUPS[newAgeGroup].difficultyLevel);
        expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(ASYNC_STORAGE_KEY, newAgeGroup);
        // Console error would be logged for the AsyncStorage error
    });

    it('should ignore invalid age groups when setAgeGroup is called', async () => {
        mockAsyncStorage.getItem.mockResolvedValue(null);
        const { result, waitForNextUpdate } = renderHook(() => useAgeGroup());
        await waitForNextUpdate();

        const invalidAgeGroup = 'toddler' as any; // Invalid type

        await act(async () => {
            await result.current.setAgeGroup(invalidAgeGroup);
        });

        // State should remain unchanged, and AsyncStorage should not be called for the invalid group
        expect(result.current.ageGroup).toBe('beginner');
        expect(result.current.difficultyLevel).toBe(AGE_GROUPS.beginner.difficultyLevel);
        expect(mockAsyncStorage.setItem).toHaveBeenCalledTimes(1); // Only for default
        expect(mockAsyncStorage.setItem).not.toHaveBeenCalledWith(ASYNC_STORAGE_KEY, invalidAgeGroup);
    });
});
