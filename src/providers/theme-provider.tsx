import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  APP_THEMES,
  APP_THEME_LABELS,
  CYBORG_THEME,
  DEFAULT_APP_THEME_ID,
  type AppThemeId,
  type AppThemeTokens,
  type SelectableAppThemeId,
  isAppThemeSelectable,
} from '@/lib/app-theme';
import {
  loadStoredAppThemeId,
  saveStoredAppThemeId,
} from '@/lib/theme-storage';

export type AppThemeContextValue = {
  themeId: SelectableAppThemeId;
  themeLabel: string;
  theme: AppThemeTokens;
  isCyborg: boolean;
  isDark: boolean;
  setThemeId: (next: AppThemeId) => void;
};

const DEFAULT_CONTEXT_VALUE: AppThemeContextValue = {
  themeId: DEFAULT_APP_THEME_ID,
  themeLabel: APP_THEME_LABELS[DEFAULT_APP_THEME_ID],
  theme: CYBORG_THEME,
  isCyborg: true,
  isDark: false,
  setThemeId: () => {},
};

const AppThemeContext = createContext<AppThemeContextValue>(DEFAULT_CONTEXT_VALUE);

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeIdState] = useState<SelectableAppThemeId>(DEFAULT_APP_THEME_ID);

  useEffect(() => {
    let active = true;
    loadStoredAppThemeId().then((stored) => {
      if (active) {
        setThemeIdState(stored);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const setThemeId = useCallback((next: AppThemeId) => {
    if (!isAppThemeSelectable(next)) {
      return;
    }
    setThemeIdState(next);
    void saveStoredAppThemeId(next);
  }, []);

  const value = useMemo<AppThemeContextValue>(() => {
    const theme = APP_THEMES[themeId];
    return {
      themeId,
      themeLabel: APP_THEME_LABELS[themeId],
      theme,
      isCyborg: themeId === 'cyborg',
      isDark: themeId === 'dark',
      setThemeId,
    };
  }, [setThemeId, themeId]);

  return (
    <AppThemeContext.Provider value={value}>
      {children}
    </AppThemeContext.Provider>
  );
}

export function useAppTheme(): AppThemeContextValue {
  return useContext(AppThemeContext);
}
