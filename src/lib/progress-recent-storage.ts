import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const RECENT_KEY_PREFIX = 'hypertrophy_progress_recent_exercises_v1_';
const MAX_STORED_RECENT_IDS = 12;

function getStorageKey(userId?: number | string | null): string {
  const clean =
    userId !== null && userId !== undefined && String(userId).trim().length > 0
      ? String(userId).trim()
      : 'default';
  return `${RECENT_KEY_PREFIX}${clean}`;
}

async function readRaw(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  }
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

async function writeRaw(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, value);
      }
    } catch {
      // Depolama hatasını sessizce yoksay
    }
    return;
  }
  try {
    await AsyncStorage.setItem(key, value);
  } catch {
    // Depolama hatasını sessizce yoksay
  }
}

function normalizeStoredIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const result: string[] = [];
  for (const item of raw) {
    if (result.length >= MAX_STORED_RECENT_IDS) break;
    if (typeof item !== 'string') continue;
    const clean = item.trim();
    if (clean.length > 0) {
      result.push(clean);
    }
  }
  return result;
}

export async function loadRecentProgressExerciseIds(
  userId?: number | string | null
): Promise<string[]> {
  const raw = await readRaw(getStorageKey(userId));
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return normalizeStoredIds(parsed);
  } catch {
    return [];
  }
}

export async function saveRecentProgressExerciseIds(
  userId: number | string | null | undefined,
  ids: readonly string[]
): Promise<void> {
  const normalized = normalizeStoredIds(ids);
  await writeRaw(getStorageKey(userId), JSON.stringify(normalized));
}
