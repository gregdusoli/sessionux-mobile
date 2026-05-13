/**
 * Sessionux Design System — Color tokens
 * Source of truth: .context/03-design-system.md
 */

// ─── Primitive Tokens ──────────────────────────────────────────────
export const primitives = {
  neutral: {
    950: '#05070B',
    900: '#0B1018',
    850: '#111827',
    800: '#172033',
    700: '#263247',
    500: '#69758A',
    300: '#B8C0CC',
    100: '#EEF2F7',
    '050': '#F8FAFC',
  },
  cyan: {
    200: '#A5F3FC',
    500: '#22D3EE',
    600: '#0891B2',
  },
  violet: {
    300: '#C4B5FD',
    500: '#8B5CF6',
  },
  green: {
    100: '#DCFCE7',
    500: '#22C55E',
  },
  amber: {
    100: '#FEF3C7',
    500: '#F59E0B',
  },
  red: {
    100: '#FEE2E2',
    500: '#EF4444',
  },
} as const;

// ─── Semantic Tokens ───────────────────────────────────────────────
export const colors = {
  dark: {
    background: primitives.neutral[950],
    surface: primitives.neutral[900],
    elevated: primitives.neutral[850],
    borderDefault: primitives.neutral[800],
    borderStrong: primitives.neutral[700],
    textPrimary: primitives.neutral[100],
    textSecondary: primitives.neutral[300],
    textMuted: primitives.neutral[500],
    actionPrimary: primitives.cyan[500],
    actionPrimaryHover: primitives.cyan[600],
    highlight: primitives.cyan[200],
    accent: primitives.violet[500],
    accentSoft: primitives.violet[300],
    online: primitives.green[500],
    onlineLight: primitives.green[100],
    warning: primitives.amber[500],
    warningLight: primitives.amber[100],
    error: primitives.red[500],
    errorLight: primitives.red[100],
  },
  light: {
    background: primitives.neutral['050'],
    surface: '#FFFFFF',
    elevated: '#FFFFFF',
    borderDefault: '#D9E1EC',
    borderStrong: '#B8C0CC',
    textPrimary: '#101828',
    textSecondary: '#344054',
    textMuted: '#667085',
    actionPrimary: primitives.cyan[600],
    actionPrimaryHover: '#0E7490',
    highlight: primitives.cyan[200],
    accent: primitives.violet[500],
    accentSoft: primitives.violet[300],
    online: '#16A34A',
    onlineLight: primitives.green[100],
    warning: '#D97706',
    warningLight: primitives.amber[100],
    error: '#DC2626',
    errorLight: primitives.red[100],
  },
} as const;

export type ThemeColors = typeof colors.dark | typeof colors.light;
export type ColorScheme = 'dark' | 'light';
