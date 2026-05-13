/**
 * Sessionux — StatusBadge Component
 * Visual indicator for connection states.
 * Always uses text alongside color (accessibility requirement).
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import { radius, spacing } from '../theme/spacing';

export type ConnectionStatus = 'online' | 'ready' | 'searching' | 'offline' | 'error';

interface StatusBadgeProps {
  status: ConnectionStatus;
}

const STATUS_CONFIG: Record<ConnectionStatus, { label: string; colorKey: string; dotKey: string }> = {
  online: { label: 'Online', colorKey: 'onlineLight', dotKey: 'online' },
  ready: { label: 'Pronto', colorKey: 'highlight', dotKey: 'actionPrimary' },
  searching: { label: 'Buscando', colorKey: 'warningLight', dotKey: 'warning' },
  offline: { label: 'Offline', colorKey: 'surface', dotKey: 'textMuted' },
  error: { label: 'Erro', colorKey: 'errorLight', dotKey: 'error' },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const { theme } = useTheme();
  const config = STATUS_CONFIG[status];

  const bgColor = (theme.colors as any)[config.colorKey] || theme.colors.surface;
  const dotColor = (theme.colors as any)[config.dotKey] || theme.colors.textMuted;

  // In dark mode, use a more subtle background
  const adaptedBg = theme.scheme === 'dark'
    ? `${dotColor}1A` // 10% opacity of the dot color
    : bgColor;

  return (
    <View
      style={[styles.container, { backgroundColor: adaptedBg }]}
      accessibilityLabel={`Status: ${config.label}`}
      accessibilityRole="text"
    >
      <View style={[styles.dot, { backgroundColor: dotColor }]} />
      <Text style={[styles.label, { color: dotColor }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing[2],
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
  },
});
