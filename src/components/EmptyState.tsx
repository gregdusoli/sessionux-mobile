/**
 * Sessionux — EmptyState Component
 * Used when no agents are detected or no devices are paired.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import { spacing } from '../theme/spacing';

interface EmptyStateProps {
  title: string;
  message: string;
  children?: React.ReactNode;
}

export function EmptyState({ title, message, children }: EmptyStateProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.container} accessibilityRole="text">
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
        {title}
      </Text>
      <Text style={[styles.message, { color: theme.colors.textSecondary }]}>
        {message}
      </Text>
      {children && <View style={styles.actions}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[8],
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    lineHeight: 30,
    textAlign: 'center',
    marginBottom: spacing[3],
  },
  message: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: spacing[6],
  },
  actions: {
    width: '100%',
    alignItems: 'center',
  },
});
