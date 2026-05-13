/**
 * Sessionux Design System — Typography tokens
 * Font: Inter (product), JetBrains Mono (code)
 */
import { Platform, TextStyle } from 'react-native';

const fontFamily = Platform.select({
  android: 'Inter',
  ios: 'Inter',
  default: 'Inter',
});

const monoFamily = Platform.select({
  android: 'JetBrainsMono',
  ios: 'JetBrains Mono',
  default: 'JetBrains Mono',
});

export const typography = {
  xs: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400' as TextStyle['fontWeight'],
  },
  xsMedium: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as TextStyle['fontWeight'],
  },
  sm: {
    fontFamily,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400' as TextStyle['fontWeight'],
  },
  smMedium: {
    fontFamily,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500' as TextStyle['fontWeight'],
  },
  md: {
    fontFamily,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400' as TextStyle['fontWeight'],
  },
  mdMedium: {
    fontFamily,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500' as TextStyle['fontWeight'],
  },
  lg: {
    fontFamily,
    fontSize: 18,
    lineHeight: 28,
    fontWeight: '500' as TextStyle['fontWeight'],
  },
  xl: {
    fontFamily,
    fontSize: 20,
    lineHeight: 30,
    fontWeight: '600' as TextStyle['fontWeight'],
  },
  '2xl': {
    fontFamily,
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '600' as TextStyle['fontWeight'],
  },
  '3xl': {
    fontFamily,
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '700' as TextStyle['fontWeight'],
  },
  mono: {
    fontFamily: monoFamily,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400' as TextStyle['fontWeight'],
  },
  monoSm: {
    fontFamily: monoFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400' as TextStyle['fontWeight'],
  },
} as const;
