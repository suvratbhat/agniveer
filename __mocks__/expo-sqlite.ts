/**
 * __mocks__/expo-sqlite.ts
 * Manual mock for expo-sqlite used during Jest tests.
 *
 * Provides a controllable in-memory SQLiteDatabase double that test files
 * can configure via mockDb.*.mockResolvedValue() / mockReturnValue().
 */

import type { SQLiteDatabase } from 'expo-sqlite';

// ─── Mock database instance ───────────────────────────────────────────────────

export const mockDb: {
  execAsync: jest.Mock;
  getAllAsync: jest.Mock;
  getFirstAsync: jest.Mock;
  closeAsync: jest.Mock;
} = {
  execAsync: jest.fn().mockResolvedValue(undefined),
  getAllAsync: jest.fn().mockResolvedValue([]),
  getFirstAsync: jest.fn().mockResolvedValue(null),
  closeAsync: jest.fn().mockResolvedValue(undefined),
};

// ─── Module surface ───────────────────────────────────────────────────────────

export const openDatabaseAsync = jest
  .fn()
  .mockResolvedValue(mockDb as unknown as SQLiteDatabase);
