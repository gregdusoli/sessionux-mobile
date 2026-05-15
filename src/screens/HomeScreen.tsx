
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useTheme } from '../theme';
import { spacing } from '../theme/spacing';
import { DeviceCard, EmptyState, ErrorAlert, Button, type ConnectionStatus } from '../components';
import { StorageService, type Binding } from '../services/StorageService';
import { DiscoveryService, type DiscoveredAgent, type DiscoveryState } from '../services/DiscoveryService';
import { UnlockService } from '../services/UnlockService';

interface HomeScreenProps {
  onNavigateToPairing: () => void;
}

/**
 * Sessionux — HomeScreen
 * Main screen showing paired agents and their status.
 * Handles the full UX state machine:
 *   Desconhecido → Buscando → Detectado → Pronto → Autorizando → Sucesso/Erro
 */
export function HomeScreen({ onNavigateToPairing }: HomeScreenProps) {
  const { theme } = useTheme();
  const [binding, setBinding] = useState<Binding | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [discoveryState, setDiscoveryState] = useState<DiscoveryState>('idle');
  const [agents, setAgents] = useState<DiscoveredAgent[]>([]);
  const [unlocking, setUnlocking] = useState(false);
  const [error, setError] = useState<{ message: string; detail?: string } | null>(null);
  const [lastUnlock, setLastUnlock] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const discoveryRef = useRef<DiscoveryService | null>(null);

  // Load binding on mount
  useEffect(() => {
    loadBinding();
    return () => {
      discoveryRef.current?.stop();
    };
  }, []);

  // Start discovery when binding is available
  useEffect(() => {
    if (binding) {
      startDiscovery();
      loadLastUnlock(binding.pcId);
    }
  }, [binding]);

  async function loadBinding() {
    setIsLoading(true);
    const saved = await StorageService.getBinding();
    setBinding(saved);
    setIsLoading(false);
  }

  async function loadLastUnlock(pcId: string) {
    const last = await StorageService.getLastUnlock(pcId);
    setLastUnlock(last);
  }

  function startDiscovery() {
    if (discoveryRef.current) {
      discoveryRef.current.stop();
    }

    const service = new DiscoveryService();
    discoveryRef.current = service;

    service.onStateChanged(setDiscoveryState);
    service.onAgentsChanged(setAgents);
    service.start();
  }

  const getConnectionStatus = useCallback((): ConnectionStatus => {
    switch (discoveryState) {
      case 'scanning':
        return 'searching';
      case 'found':
        return agents.length > 0 ? 'online' : 'searching';
      case 'error':
        return 'error';
      default:
        return 'offline';
    }
  }, [discoveryState, agents]);

  async function handleUnlock() {
    if (!binding) return;

    setUnlocking(true);
    setError(null);

    const result = await UnlockService.performUnlock(binding);

    setUnlocking(false);

    switch (result.status) {
      case 'success':
        setLastUnlock(new Date().toISOString());
        // Brief success feedback — no animation that delays UX
        break;

      case 'clock_skew':
        setError({
          message: 'O relógio do celular parece estar fora de sincronização.',
          detail: `Servidor: ${result.serverTime}. O drift foi corrigido, tente novamente.`,
        });
        break;

      case 'no_biometrics':
        setError({
          message: 'Biometria forte não detectada.',
          detail: 'Configure impressão digital ou reconhecimento facial no seu dispositivo.',
        });
        break;

      case 'biometric_failed':
        setError({ message: 'Autenticação biométrica falhou ou foi cancelada.' });
        break;

      case 'key_invalidated':
        setError({
          message: 'Chave de segurança invalidada.',
          detail: 'A biometria foi alterada. Faça o pareamento novamente.',
        });
        break;

      case 'invalid_signature':
        setError({
          message: 'Assinatura inválida.',
          detail: 'Remova este pareamento e faça o vínculo novamente.',
        });
        break;

      case 'network_error':
        setError({
          message: 'Não foi possível conectar ao Desktop Agent.',
          detail: result.message,
        });
        break;

      case 'server_error':
        setError({
          message: 'Não foi possível validar este desbloqueio.',
          detail: result.message,
        });
        break;

      case 'timeout':
        setError({
          message: 'A conexão com o Agent expirou.',
          detail: 'Verifique se ambos os dispositivos estão na mesma rede Wi-Fi.',
        });
        break;
    }
  }

  async function handleUnpair() {
    Alert.alert(
      'Remover pareamento',
      'Tem certeza que deseja remover o vínculo com este computador?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            discoveryRef.current?.stop();
            await StorageService.clearBinding();
            setBinding(null);
            setAgents([]);
            setLastUnlock(null);
          },
        },
      ]
    );
  }

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadBinding();
    if (binding) {
      startDiscovery();
    }
    setRefreshing(false);
  }, [binding]);

  // ─── Loading State ─────────────────────────────────────────
  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.actionPrimary} />
      </View>
    );
  }

  // ─── Desconhecido State (no pairing) ───────────────────────
  if (!binding) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Sessionux</Text>
        <EmptyState
          title="Nenhum Agent pareado"
          message="Pareie seu smartphone para desbloquear sua sessão Linux com biometria."
        >
          <Button
            title="Parear com Desktop Agent"
            onPress={onNavigateToPairing}
            variant="primary"
          />
        </EmptyState>
      </View>
    );
  }

  // ─── Paired State ──────────────────────────────────────────
  const status = getConnectionStatus();

  return (
    <ScrollView
      style={[styles.scrollContainer, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Sessionux</Text>

      {/* Discovery indicator */}
      {discoveryState === 'scanning' && (
        <View style={styles.scanningRow}>
          <ActivityIndicator size="small" color={theme.colors.warning} />
          <Text style={[styles.scanningText, { color: theme.colors.textMuted }]}>
            Buscando Agent na rede...
          </Text>
        </View>
      )}

      {/* Error alert */}
      {error && (
        <ErrorAlert
          message={error.message}
          detail={error.detail}
          onRetry={status !== 'offline' ? handleUnlock : undefined}
          onDismiss={() => setError(null)}
        />
      )}

      {/* Paired device card */}
      <DeviceCard
        hostname={binding.deviceName || binding.pcId.substring(0, 8)}
        ip={binding.serverIp}
        lastUnlock={lastUnlock || undefined}
        status={status}
        onUnlock={handleUnlock}
        onRemove={handleUnpair}
        unlocking={unlocking}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[6],
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing[6],
    paddingTop: spacing[16],
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 40,
    marginBottom: spacing[8],
  },
  scanningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[4],
  },
  scanningText: {
    marginLeft: spacing[2],
    fontSize: 14,
    lineHeight: 20,
  },
});
