import { AppState } from 'react-native';
import Zeroconf from 'react-native-zeroconf';
import { DiscoveryService } from './DiscoveryService';
import { StorageService } from './StorageService';

type ZeroconfHandler = (...args: any[]) => void;

const zeroconfInstances: MockZeroconf[] = [];

class MockZeroconf {
  handlers = new Map<string, ZeroconfHandler>();
  on = vi.fn((event: string, handler: ZeroconfHandler) => {
    this.handlers.set(event, handler);
  });
  removeDeviceListeners = vi.fn();
  scan = vi.fn();
  stop = vi.fn();

  emit(event: string, ...args: any[]) {
    this.handlers.get(event)?.(...args);
  }
}

vi.mock('react-native-zeroconf', () => ({
  default: vi.fn(function createMockZeroconf() {
    const instance = new MockZeroconf();
    zeroconfInstances.push(instance);
    return instance;
  }),
}));

const appStateListeners: ((state: string) => void)[] = [];

vi.mock('react-native', () => ({
  AppState: {
    addEventListener: vi.fn((_event: string, listener: (state: string) => void) => {
      appStateListeners.push(listener);
      return { remove: vi.fn() };
    }),
  },
}));

vi.mock('./StorageService', () => ({
  StorageService: {
    getBinding: vi.fn(async () => null),
    saveBinding: vi.fn(async () => true),
  },
}));

describe('DiscoveryService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    zeroconfInstances.length = 0;
    appStateListeners.length = 0;
    vi.mocked(StorageService.getBinding).mockResolvedValue(null);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('scans for the official Sessionux mDNS service', () => {
    const service = new DiscoveryService();

    service.start();

    expect(Zeroconf).toHaveBeenCalledTimes(1);
    expect(zeroconfInstances[0]!.scan).toHaveBeenCalledWith(
      'sessionux',
      'tcp',
      'local.'
    );
    expect(AppState.addEventListener).toHaveBeenCalledWith(
      'change',
      expect.any(Function)
    );
  });

  it('publishes resolved agents and caches changed IPs', async () => {
    vi.mocked(StorageService.getBinding).mockResolvedValue({
      pcId: 'pc-1',
      deviceId: 'device-1',
      deviceName: 'phone',
      serverIp: '192.168.1.9',
      serverPort: 3917,
    });

    const service = new DiscoveryService();
    const agentsChanged = vi.fn();
    const stateChanged = vi.fn();
    service.onAgentsChanged(agentsChanged);
    service.onStateChanged(stateChanged);
    service.start();

    zeroconfInstances[0]!.emit('resolved', {
      addresses: ['192.168.1.10'],
      host: 'sessionux.local',
      name: 'Sessionux Agent',
      port: 3917,
      txt: { v: '1.0' },
    });

    await vi.runAllTicks();

    expect(stateChanged).toHaveBeenCalledWith('found');
    expect(agentsChanged).toHaveBeenCalledWith([
      {
        host: 'sessionux.local',
        ip: '192.168.1.10',
        name: 'Sessionux Agent',
        port: 3917,
        txt: { v: '1.0' },
      },
    ]);
    expect(StorageService.saveBinding).toHaveBeenCalledWith({
      pcId: 'pc-1',
      deviceId: 'device-1',
      deviceName: 'phone',
      serverIp: '192.168.1.10',
      serverPort: 3917,
    });
  });

  it('uses fast retry after an empty scan window', () => {
    const service = new DiscoveryService();
    service.start();

    expect(zeroconfInstances[0]!.scan).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(10000);
    expect(zeroconfInstances[0]!.stop).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1000);
    expect(zeroconfInstances[0]!.scan).toHaveBeenCalledTimes(2);
  });

  it('rescans when the app returns to the foreground', () => {
    const service = new DiscoveryService();
    service.start();

    appStateListeners[0]!('active');

    expect(zeroconfInstances[0]!.scan).toHaveBeenCalledTimes(2);
  });

  it('cleans up scanning, listeners, and timers on stop', () => {
    const service = new DiscoveryService();
    service.start();
    service.stop();

    expect(zeroconfInstances[0]!.stop).toHaveBeenCalled();
    expect(zeroconfInstances[0]!.removeDeviceListeners).toHaveBeenCalled();

    vi.advanceTimersByTime(11000);
    expect(zeroconfInstances[0]!.scan).toHaveBeenCalledTimes(1);
  });

  it('does not crash when the native Zeroconf binding is unavailable', () => {
    const service = new DiscoveryService();
    const stateChanged = vi.fn();
    service.onStateChanged(stateChanged);
    zeroconfInstances[0]!.scan.mockImplementation(() => {
      throw new TypeError("Cannot read property 'scan' of null");
    });

    expect(() => service.start()).not.toThrow();
    expect(stateChanged).toHaveBeenCalledWith('error');

    expect(() => service.stop()).not.toThrow();
  });
});
