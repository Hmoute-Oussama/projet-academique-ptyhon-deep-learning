import { useCallback, useEffect, useState } from 'react';
import { applyTheme, getPreferredTheme, getStoredTheme, type Theme } from '@/lib/theme';

export interface UseDarkModeResult {
  theme: Theme;
  isDark: boolean;
  toggle: () => void;
  setTheme: (theme: Theme) => void;
}

/** Gestion du thème clair/sombre, persistée dans `localStorage`. */
export function useDarkMode(): UseDarkModeResult {
  const [theme, setThemeState] = useState<Theme>(() => getStoredTheme() ?? getPreferredTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const setTheme = useCallback((next: Theme) => setThemeState(next), []);
  const toggle = useCallback(
    () => setThemeState((current) => (current === 'dark' ? 'light' : 'dark')),
    [],
  );

  return { theme, isDark: theme === 'dark', toggle, setTheme };
}
