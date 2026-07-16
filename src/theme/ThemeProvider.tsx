import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { buildTheme, type Theme } from './tokens';

type ThemeMode = 'system' | 'light' | 'dark';

type ThemeContextValue = Theme & {
  /** Préférence choisie par l'utilisateur (système par défaut). */
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  /** Bascule clair/sombre (ligne « Thème » du profil). */
  toggle: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>('system');

  const scheme: 'light' | 'dark' =
    mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  const toggle = useCallback(() => {
    setMode(scheme === 'dark' ? 'light' : 'dark');
  }, [scheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({ ...buildTheme(scheme), mode, setMode, toggle }),
    [scheme, mode, toggle],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme doit être utilisé dans un ThemeProvider');
  }
  return ctx;
}
