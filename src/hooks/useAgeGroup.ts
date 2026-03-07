// src/hooks/useAgeGroup.ts
import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Define the possible age groups and their associated difficulty levels.
export type AgeGroup = 'beginner' | 'explorer' | 'advanced';

interface AgeGroupConfig {
    label: string;
    difficultyLevel: number;
}

export const AGE_GROUPS: Record<AgeGroup, AgeGroupConfig> = {
    beginner: { label: 'Beginner (Ages 2-4)', difficultyLevel: 1 },
    explorer: { label: 'Explorer (Ages 5-8)', difficultyLevel: 2 },
    advanced: { label: 'Advanced (Ages 9-12)', difficultyLevel: 3 },
};

const ASYNC_STORAGE_KEY = '@agniveer:ageGroup';

export const useAgeGroup = () => {
    const [ageGroup, setAgeGroupState] = useState<AgeGroup>('beginner'); // Default to beginner
    const [isLoading, setIsLoading] = useState(true);

    const getStoredAgeGroup = useCallback(async (): Promise<AgeGroup | null> => {
        try {
            const storedValue = await AsyncStorage.getItem(ASYNC_STORAGE_KEY);
            if (storedValue && AGE_GROUPS[storedValue as AgeGroup]) {
                return storedValue as AgeGroup;
            }
            // If stored value is invalid or not found, return null to trigger default setting
            return null;
        } catch (error) {
            console.error('Error retrieving age group from AsyncStorage:', error);
            return null;
        }
    }, []);

    useEffect(() => {
        const loadAgeGroup = async () => {
            setIsLoading(true);
            const storedAgeGroup = await getStoredAgeGroup();
            if (storedAgeGroup) {
                setAgeGroupState(storedAgeGroup);
            } else {
                // Set default if no stored value or error occurred
                setAgeGroupState('beginner');
                // Optionally, save the default immediately if none was found
                try {
                    await AsyncStorage.setItem(ASYNC_STORAGE_KEY, 'beginner');
                } catch (error) {
                    console.error('Error saving default age group to AsyncStorage:', error);
                }
            }
            setIsLoading(false);
        };
        loadAgeGroup();
    }, [getStoredAgeGroup]); // Dependency array includes getStoredAgeGroup

    const setAgeGroup = useCallback(async (newAgeGroup: AgeGroup) => {
        if (AGE_GROUPS[newAgeGroup]) {
            try {
                await AsyncStorage.setItem(ASYNC_STORAGE_KEY, newAgeGroup);
                setAgeGroupState(newAgeGroup);
            } catch (error) {
                console.error('Error saving age group to AsyncStorage:', error);
                // Optionally, provide feedback to the user about the save failure
            }
        } else {
            console.warn(`Invalid age group provided: ${newAgeGroup}`);
        }
    }, []);

    const currentDifficultyLevel = AGE_GROUPS[ageGroup].difficultyLevel;

    return {
        ageGroup,
        difficultyLevel: currentDifficultyLevel,
        setAgeGroup,
        isLoading,
    };
};
