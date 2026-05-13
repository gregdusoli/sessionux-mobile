/**
 * Sessionux — Smoke tests for theme tokens
 */
import { describe, it, expect } from 'vitest';
import { colors, primitives } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { motion } from '../theme/motion';

describe('Theme Tokens', () => {
  describe('Colors', () => {
    it('should have dark and light schemes', () => {
      expect(colors.dark).toBeDefined();
      expect(colors.light).toBeDefined();
    });

    it('should have all required semantic tokens in dark', () => {
      expect(colors.dark.background).toBe(primitives.neutral[950]);
      expect(colors.dark.surface).toBe(primitives.neutral[900]);
      expect(colors.dark.textPrimary).toBe(primitives.neutral[100]);
      expect(colors.dark.actionPrimary).toBe(primitives.cyan[500]);
      expect(colors.dark.online).toBe(primitives.green[500]);
      expect(colors.dark.error).toBe(primitives.red[500]);
      expect(colors.dark.warning).toBe(primitives.amber[500]);
    });

    it('should have all required semantic tokens in light', () => {
      expect(colors.light.background).toBe(primitives.neutral['050']);
      expect(colors.light.surface).toBe('#FFFFFF');
      expect(colors.light.textPrimary).toBe('#101828');
      expect(colors.light.actionPrimary).toBe(primitives.cyan[600]);
    });

    it('dark and light should have the same keys', () => {
      const darkKeys = Object.keys(colors.dark).sort();
      const lightKeys = Object.keys(colors.light).sort();
      expect(darkKeys).toEqual(lightKeys);
    });
  });

  describe('Spacing', () => {
    it('should use 4px base', () => {
      expect(spacing[1]).toBe(4);
      expect(spacing[2]).toBe(8);
      expect(spacing[4]).toBe(16);
    });
  });

  describe('Radius', () => {
    it('should have all size tokens', () => {
      expect(radius.sm).toBe(6);
      expect(radius.md).toBe(10);
      expect(radius.lg).toBe(14);
      expect(radius.xl).toBe(20);
      expect(radius.full).toBe(999);
    });
  });

  describe('Motion', () => {
    it('should have timing tokens', () => {
      expect(motion.fast).toBe(120);
      expect(motion.normal).toBe(180);
      expect(motion.slow).toBe(280);
    });
  });
});
