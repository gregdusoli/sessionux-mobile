
import Zeroconf from 'react-native-zeroconf';
import { AppState, type AppStateStatus } from 'react-native';
import { StorageService } from './StorageService';

export interface DiscoveredAgent {
  name: string;
  host: string;
  ip: string;
  port: number;
  txt: Record<string, string>;
}

export type DiscoveryState = 'idle' | 'scanning' | 'found' | 'error';
type DiscoveryListener = (agents: DiscoveredAgent[]) => void;
type StateListener = (state: DiscoveryState) => void;

/**
 * Sessionux — DiscoveryService
 * mDNS browser for discovering Agent instances on the local network.
 * Uses react-native-zeroconf.
 *
 * Features:
 * - Browse for _sessionux._tcp services
 * - Resolve hostname
 * - Cache last known IP
 * - Fast-retry + exponential backoff
 * - Wi-Fi change trigger
 * - Avoid continuous scanning
 */
export class DiscoveryService {
  private zeroconf: Zeroconf;
  private isZeroconfAvailable = true;
  private hasReportedUnavailableZeroconf = false;
  private agents: Map<string, DiscoveredAgent> = new Map();
  private listeners: Set<DiscoveryListener> = new Set();
  private stateListeners: Set<StateListener> = new Set();
  private state: DiscoveryState = 'idle';
  private retryCount = 0;
  private retryTimeout: ReturnType<typeof setTimeout> | null = null;
  private scanTimeout: ReturnType<typeof setTimeout> | null = null;
  private appStateSubscription: ReturnType<typeof AppState.addEventListener> | null = null;

  // Fast-retry: 1s, then backoff: 2s, 4s, 8s, capped at 30s
  private readonly FAST_RETRY_INTERVAL = 1000;
  private readonly MAX_BACKOFF = 30000;
  private readonly SCAN_DURATION = 10000; // Stop scanning after 10s

  constructor() {
    this.zeroconf = new Zeroconf();
    this.setupListeners();
  }

  private setupListeners() {
    this.zeroconf.on('resolved', (service: any) => {
      const agent: DiscoveredAgent = {
        name: service.name,
        host: service.host,
        ip: service.addresses?.[0] || '',
        port: service.port,
        txt: service.txt || {},
      };

      if (agent.ip) {
        this.agents.set(agent.name, agent);
        this.setState('found');
        this.notifyListeners();

        // Cache the last known IP
        this.cacheAgentIp(agent);
      }
    });

    this.zeroconf.on('remove', (name: string) => {
      this.agents.delete(name);
      this.notifyListeners();
      if (this.agents.size === 0) {
        this.setState('idle');
      }
    });

    this.zeroconf.on('error', (err: any) => {
      console.error('Zeroconf error:', err);
      this.setState('error');
      this.scheduleRetry();
    });

    this.zeroconf.on('start', () => {
      this.setState('scanning');
    });

    this.zeroconf.on('stop', () => {
      if (this.agents.size === 0) {
        this.setState('idle');
      }
    });
  }

  /**
   * Starts scanning for Sessionux agents.
   * Automatically stops after SCAN_DURATION to avoid battery drain.
   */
  start() {
    this.retryCount = 0;
    this.scan();
    this.monitorAppState();
  }

  private scan() {
    this.clearTimers();
    if (!this.isZeroconfAvailable) {
      this.setState('error');
      return;
    }

    try {
      this.zeroconf.scan('sessionux', 'tcp', 'local.');
    } catch (error) {
      this.handleZeroconfFailure('scan', error);
      return;
    }

    // Stop scanning after duration to save battery
    this.scanTimeout = setTimeout(() => {
      this.stopZeroconf();

      if (this.agents.size === 0) {
        this.scheduleRetry();
      }
    }, this.SCAN_DURATION);
  }

  /**
   * Stops all scanning and cleanup.
   */
  stop() {
    this.clearTimers();
    this.stopZeroconf();
    this.removeZeroconfListeners();
    this.setState('idle');

    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }
  }

  /**
   * Monitors app state to re-scan when app comes to foreground.
   * This serves as a proxy for Wi-Fi change detection.
   */
  private monitorAppState() {
    this.appStateSubscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'active') {
          // Re-scan when app becomes active (potential Wi-Fi change)
          this.retryCount = 0;
          this.scan();
        }
      }
    );
  }

  private scheduleRetry() {
    if (this.retryTimeout || !this.isZeroconfAvailable) return;

    const delay = this.retryCount === 0
      ? this.FAST_RETRY_INTERVAL
      : Math.min(
        this.FAST_RETRY_INTERVAL * Math.pow(2, this.retryCount),
        this.MAX_BACKOFF
      );

    this.retryCount++;

    this.retryTimeout = setTimeout(() => {
      this.retryTimeout = null;
      this.scan();
    }, delay);
  }

  private clearTimers() {
    if (this.retryTimeout) {
      clearTimeout(this.retryTimeout);
      this.retryTimeout = null;
    }
    if (this.scanTimeout) {
      clearTimeout(this.scanTimeout);
      this.scanTimeout = null;
    }
  }

  private stopZeroconf() {
    if (!this.isZeroconfAvailable) {
      return;
    }

    try {
      this.zeroconf.stop();
    } catch (error) {
      this.handleZeroconfFailure('stop', error);
    }
  }

  private removeZeroconfListeners() {
    try {
      this.zeroconf.removeDeviceListeners();
    } catch (error) {
      this.handleZeroconfFailure('listener cleanup', error);
    }
  }

  private handleZeroconfFailure(operation: string, error: unknown) {
    this.isZeroconfAvailable = false;
    this.setState('error');

    const message = error instanceof Error ? error.message : String(error);
    const isMissingNativeBinding = message.includes("Cannot read property");

    if (isMissingNativeBinding) {
      if (!this.hasReportedUnavailableZeroconf) {
        this.hasReportedUnavailableZeroconf = true;
        console.warn(
          'Zeroconf is unavailable in this runtime; discovery is disabled.'
        );
      }
      return;
    }

    console.error(`Zeroconf ${operation} failed:`, error);
  }

  private async cacheAgentIp(agent: DiscoveredAgent) {
    try {
      const binding = await StorageService.getBinding();
      if (binding && binding.serverIp !== agent.ip) {
        await StorageService.saveBinding({
          ...binding,
          serverIp: agent.ip,
        });
      }
    } catch {
      // Silently fail - caching is best-effort
    }
  }

  private setState(state: DiscoveryState) {
    this.state = state;
    this.stateListeners.forEach((listener) => listener(state));
  }

  private notifyListeners() {
    const agentList = Array.from(this.agents.values());
    this.listeners.forEach((listener) => listener(agentList));
  }

  // ─── Public API ──────────────────────────────────────────────

  getAgents(): DiscoveredAgent[] {
    return Array.from(this.agents.values());
  }

  getState(): DiscoveryState {
    return this.state;
  }

  onAgentsChanged(listener: DiscoveryListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onStateChanged(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }
}
