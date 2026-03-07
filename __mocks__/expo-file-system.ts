/**
 * __mocks__/expo-file-system.ts
 * Manual mock for expo-file-system used during Jest tests.
 */

export const documentDirectory = 'file:///mock/documents/';

export const getInfoAsync = jest.fn().mockResolvedValue({ exists: true });

export const makeDirectoryAsync = jest.fn().mockResolvedValue(undefined);

export const copyAsync = jest.fn().mockResolvedValue(undefined);
