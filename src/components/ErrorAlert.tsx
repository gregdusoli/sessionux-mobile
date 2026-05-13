/**
 * Sessionux — ErrorAlert Component
 * Shows a human-friendly error with optional technical detail.
 * Never displays secrets. Always offers a next action.
 */
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import { radius, spacing } from '../theme/spacing';

interface ErrorAlertProps {
  message: string;
  detail?: string | undefined;
  onRetry?: (() => void) | undefined;
  onDismiss?: (() => void) | undefined;
}

export function ErrorAlert({ message, detail, onRetry, onDismiss }: ErrorAlertProps) {
  const { theme } = useTheme();
  const [showDetail, setShowDetail] = useState(false);

  const bgColor = theme.scheme === 'dark'
    ? `${theme.colors.error}1A`
    : theme.colors.errorLight;

  return (
    <View
      style={[styles.container, { backgroundColor: bgColor, borderColor: `${theme.colors.error}33` }]}
      accessibilityRole="alert"
    >
      <Text style={[styles.message, { color: theme.colors.textPrimary }]}>
        {message}
      </Text>

      {detail && (
        <TouchableOpacity onPress={() => setShowDetail(!showDetail)}>
          <Text style={[styles.detailToggle, { color: theme.colors.textMuted }]}>
            {showDetail ? 'Ocultar detalhes' : 'Mostrar detalhes'}
          </Text>
        </TouchableOpacity>
      )}

      {showDetail && detail && (
        <Text style={[styles.detail, { color: theme.colors.textMuted }]}>
          {detail}
        </Text>
      )}

      <View style={styles.actions}>
        {onRetry && (
          <TouchableOpacity onPress={onRetry} style={styles.actionButton}>
            <Text style={[styles.actionText, { color: theme.colors.actionPrimary }]}>
              Tentar novamente
            </Text>
          </TouchableOpacity>
        )}
        {onDismiss && (
          <TouchableOpacity onPress={onDismiss} style={styles.actionButton}>
            <Text style={[styles.actionText, { color: theme.colors.textMuted }]}>
              Fechar
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing[4],
    marginBottom: spacing[4],
  },
  message: {
    fontSize: 16,
    fontWeight: '500',
    lineHeight: 24,
    marginBottom: spacing[2],
  },
  detailToggle: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: spacing[2],
  },
  detail: {
    fontSize: 12,
    fontFamily: 'monospace',
    lineHeight: 16,
    marginBottom: spacing[3],
  },
  actions: {
    flexDirection: 'row',
    gap: spacing[4],
    marginTop: spacing[2],
  },
  actionButton: {
    paddingVertical: spacing[1],
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
});
