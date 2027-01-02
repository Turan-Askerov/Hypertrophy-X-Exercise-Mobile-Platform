import { useMemo } from 'react';

import { useAppTheme } from '@/providers/theme-provider';

export function useTheme() {
  const { theme } = useAppTheme();

  return useMemo(
    () => ({
      text: theme.text,
      background: theme.background,
      backgroundElement: theme.surface,
      backgroundSelected: theme.surfaceElevated,
      textSecondary: theme.textSecondary,
    }),
    [theme]
  );
}
