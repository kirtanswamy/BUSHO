import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppTheme, createTheme, ThemeMode, TypeScale, TYPE_SCALE } from './tokens';

type ThemeContextValue = {
  theme: AppTheme;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  typeScale: number;
  typeScaleChoice: TypeScale;
  setTypeScaleChoice: (scale: TypeScale) => void;
  preferencesReady: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const PREFERENCES_KEY = '@busho/worker-mobile/accessibility-preferences/v1';

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'highContrast';
}
function isTypeScale(value: unknown): value is TypeScale {
  return value === 'A-' || value === 'A' || value === 'A+';
}

export function ThemeProvider({ children }: React.PropsWithChildren) {
  const [mode, setMode] = useState<ThemeMode>('light');
  const [typeScaleChoice, setTypeScaleChoice] = useState<TypeScale>('A');
  const [preferencesReady, setPreferencesReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(PREFERENCES_KEY).then((raw) => {
      if (!mounted || !raw) return;
      try {
        const saved = JSON.parse(raw) as { mode?: unknown; typeScaleChoice?: unknown };
        if (isThemeMode(saved.mode)) setMode(saved.mode);
        if (isTypeScale(saved.typeScaleChoice)) setTypeScaleChoice(saved.typeScaleChoice);
      } catch {
        // Ignore invalid local preferences and keep accessible defaults.
      }
    }).catch(() => {
      // Preference storage is non-critical; the app remains usable with defaults.
    }).finally(() => {
      if (mounted) setPreferencesReady(true);
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!preferencesReady) return;
    void AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify({ mode, typeScaleChoice })).catch(() => undefined);
  }, [preferencesReady, mode, typeScaleChoice]);

  const value = useMemo(() => ({
    theme: createTheme(mode),
    mode,
    setMode,
    typeScale: TYPE_SCALE[typeScaleChoice],
    typeScaleChoice,
    setTypeScaleChoice,
    preferencesReady,
  }), [mode, typeScaleChoice, preferencesReady]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used within ThemeProvider');
  return value;
}
