import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import {
  DEFAULT_APP_THEME_ID,
  type SelectableAppThemeId,
  resolveSelectableAppThemeId,
} from './app-theme.ts';

const APP_THEME_STORAGE_KEY = 'hypertrophy_app_theme_v1';

async function readRaw(): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return typeof localStorage !== 'undefined'
        ? localStorage.getItem(APP_THEME_STORAGE_KEY)
        : null;
    } catch {
      return null;
    }
  }
  try {
    return await AsyncStorage.getItem(APP_THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

async function writeRaw(value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(APP_THEME_STORAGE_KEY, value);
      }
    } catch {
      // Depolama hatasını sessizce yoksay
    }
    return;
  }
  try {
    await AsyncStorage.setItem(APP_THEME_STORAGE_KEY, value);
  } catch {
    // Depolama hatasını sessizce yoksay
  }
}

export async function loadStoredAppThemeId(): Promise<SelectableAppThemeId> {
  const raw = await readRaw();
  if (!raw) return DEFAULT_APP_THEME_ID;
  return resolveSelectableAppThemeId(raw.trim());
}

export async function saveStoredAppThemeId(themeId: SelectableAppThemeId): Promise<void> {
  await writeRaw(themeId);
}
