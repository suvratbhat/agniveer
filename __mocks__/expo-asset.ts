/**
 * __mocks__/expo-asset.ts
 * Manual mock for expo-asset used during Jest tests.
 */

export const mockAsset = {
  localUri: 'file:///mock/assets/kidopedia.db',
};

export const Asset = {
  loadAsync: jest.fn().mockResolvedValue([mockAsset]),
};
