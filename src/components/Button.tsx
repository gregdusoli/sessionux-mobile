/**
 * Sessionux — Button Component
 * Variants: primary, secondary, ghost, danger
 * States: default, loading, disabled
 */
import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { useTheme } from '../theme';
import { radius, spacing } from '../theme/spacing';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: ViewStyle;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const { theme } = useTheme();
  const isDisabled = disabled || loading;

  const containerStyle = getContainerStyle(variant, theme.colors, isDisabled);
  const textStyle = getTextStyle(variant, theme.colors, isDisabled);

  return (
    <TouchableOpacity
      style={[styles.container, containerStyle, style]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textStyle.color} />
      ) : (
        <Text style={[styles.text, textStyle]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

function getContainerStyle(
  variant: ButtonVariant,
  colors: any,
  disabled: boolean
): ViewStyle {
  const base: ViewStyle = { opacity: disabled ? 0.5 : 1 };

  switch (variant) {
    case 'primary':
      return { ...base, backgroundColor: colors.actionPrimary };
    case 'secondary':
      return {
        ...base,
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: colors.borderStrong,
      };
    case 'ghost':
      return { ...base, backgroundColor: 'transparent' };
    case 'danger':
      return { ...base, backgroundColor: colors.error };
  }
}

function getTextStyle(
  variant: ButtonVariant,
  colors: any,
  _disabled: boolean
): TextStyle {
  switch (variant) {
    case 'primary':
      return { color: '#FFFFFF' };
    case 'secondary':
      return { color: colors.textPrimary };
    case 'ghost':
      return { color: colors.actionPrimary };
    case 'danger':
      return { color: '#FFFFFF' };
  }
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.lg,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[6],
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  text: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
  },
});
