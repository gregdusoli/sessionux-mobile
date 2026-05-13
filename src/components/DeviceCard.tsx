/**
 * Sessionux — DeviceCard Component
 * Represents a paired Agent on the mobile app.
 * Shows hostname, status, IP, last unlock, and unlock CTA.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import { radius, spacing } from '../theme/spacing';
import { StatusBadge, type ConnectionStatus } from './StatusBadge';
import { Button } from './Button';

interface DeviceCardProps {
  hostname: string;
  ip: string;
  lastUnlock?: string | undefined;
  status: ConnectionStatus;
  onUnlock?: (() => void) | undefined;
  onRemove?: (() => void) | undefined;
  unlocking?: boolean | undefined;
}

export function DeviceCard({
  hostname,
  ip,
  lastUnlock,
  status,
  onUnlock,
  onRemove,
  unlocking = false,
}: DeviceCardProps) {
  const { theme } = useTheme();

  const canUnlock = status === 'online' || status === 'ready';
  const formattedLastUnlock = lastUnlock
    ? new Date(lastUnlock).toLocaleString()
    : 'Nenhum';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.borderDefault,
        },
      ]}
      accessibilityRole="summary"
      accessibilityLabel={`Agent ${hostname}, status ${status}`}
    >
      {/* Line 1: hostname + status */}
      <View style={styles.headerRow}>
        <Text style={[styles.hostname, { color: theme.colors.textPrimary }]}>
          {hostname}
        </Text>
        <StatusBadge status={status} />
      </View>

      {/* Line 2: IP + last unlock */}
      <View style={styles.detailRow}>
        <Text style={[styles.detail, { color: theme.colors.textSecondary }]}>
          {ip}
        </Text>
        <Text style={[styles.detail, { color: theme.colors.textMuted }]}>
          Último: {formattedLastUnlock}
        </Text>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        {canUnlock && onUnlock && (
          <Button
            title={`Desbloquear ${hostname}`}
            onPress={onUnlock}
            variant="primary"
            loading={unlocking}
            accessibilityLabel={`Desbloquear ${hostname} com biometria`}
            style={styles.unlockButton}
          />
        )}
        {onRemove && (
          <Button
            title="Remover"
            onPress={onRemove}
            variant="ghost"
            accessibilityLabel={`Remover dispositivo ${hostname}`}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing[6],
    marginBottom: spacing[4],
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  hostname: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 28,
    flexShrink: 1,
    marginRight: spacing[3],
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[5],
  },
  detail: {
    fontSize: 14,
    lineHeight: 20,
  },
  actions: {
    gap: spacing[2],
  },
  unlockButton: {
    width: '100%',
  },
});
