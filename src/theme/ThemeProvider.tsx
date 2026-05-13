/**
 * Sessionux Design System — Theme Provider
 * Provides dark/light theme context to the entire app.
 */
import React, { createContext, useContext, useState, useEffect, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { colors, type ThemeColors, type ColorScheme } from './colors';
import { spacing, radius } from './spacing';
import { typography } from './typography';
import { motion } from './motion';

export interface Theme {
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  motion: typeof motion;
  scheme: ColorScheme;
}

interface ThemeContextValue {
  theme: Theme;
  scheme: ColorScheme;
  setScheme: (scheme: ColorScheme) => void;
  toggleScheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function buildTheme(scheme: ColorScheme): Theme {
  return {
    colors: colors[scheme],
    spacing,
    radius,
    typography,
    motion,
    scheme,
  };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [scheme, setScheme] = useState<ColorScheme>(
    (systemScheme as ColorScheme) || 'dark'
  );

  useEffect(() => {
    if (systemScheme) {
      setScheme(systemScheme as ColorScheme);
    }
  }, [systemScheme]);

  const toggleScheme = () => {
    setScheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const value = useMemo(
    () => ({
      theme: buildTheme(scheme),
      scheme,
      setScheme,
      toggleScheme,
    }),
    [scheme]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
