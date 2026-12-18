import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import type { WorkoutCreate } from '@/types/workout';

const DRAFT_KEY_PREFIX = 'hypertrophy_workout_draft_v1_';

function getDraftKey(userId: number | string): string {
  return `${DRAFT_KEY_PREFIX}${userId}`;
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

async function removeRaw(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
      }
    } catch {
      // Depolama hatasını sessizce yoksay
    }
    return;
  }
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // Depolama hatasını sessizce yoksay
  }
}

export async function loadWorkoutDraft(
  userId: number | string | null | undefined
): Promise<WorkoutCreate | null> {
  if (userId === null || userId === undefined || userId === '') return null;
  const raw = await readRaw(getDraftKey(userId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<WorkoutCreate>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.exercises)) {
      return null;
    }
    return {
      date: typeof parsed.date === 'string' ? parsed.date : '',
      session_type: typeof parsed.session_type === 'string' ? parsed.session_type : '',
      notes: typeof parsed.notes === 'string' ? parsed.notes : '',
      gym_id: parsed.gym_id ?? null,
      gym_name: parsed.gym_name ?? null,
      exercises: parsed.exercises,
    };
  } catch {
    return null;
  }
}

export async function saveWorkoutDraft(
  userId: number | string | null | undefined,
  draft: WorkoutCreate
): Promise<void> {
  if (userId === null || userId === undefined || userId === '') return;
  try {
    const serialized = JSON.stringify(draft);
    await writeRaw(getDraftKey(userId), serialized);
  } catch {
    // JSON serileştirme hatasını sessizce yoksay
  }
}

export async function clearWorkoutDraft(
  userId: number | string | null | undefined
): Promise<void> {
  if (userId === null || userId === undefined || userId === '') return;
  await removeRaw(getDraftKey(userId));
}
