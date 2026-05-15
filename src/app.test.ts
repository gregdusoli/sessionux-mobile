/**
 * Sessionux Mobile — application smoke test
 */
vi.mock('expo-status-bar', () => ({
  StatusBar: () => null,
}));

vi.mock('react-native', () => ({
  Alert: { alert: vi.fn() },
  ActivityIndicator: 'ActivityIndicator',
  AppState: {
    addEventListener: vi.fn(() => ({ remove: vi.fn() })),
  },
  Platform: {
    OS: 'android',
    select: (values: Record<string, unknown>) => values.android ?? values.default,
  },
  RefreshControl: 'RefreshControl',
  SafeAreaView: 'SafeAreaView',
  ScrollView: 'ScrollView',
  StyleSheet: { create: (styles: unknown) => styles },
  Text: 'Text',
  TextInput: 'TextInput',
  TouchableOpacity: 'TouchableOpacity',
  View: 'View',
  useColorScheme: () => 'dark',
}));

vi.mock('expo-local-authentication', () => ({
  SecurityLevel: { BIOMETRIC_STRONG: 3 },
  authenticateAsync: vi.fn(async () => ({ success: true })),
  getEnrolledLevelAsync: vi.fn(async () => 3),
  hasHardwareAsync: vi.fn(async () => true),
  isEnrolledAsync: vi.fn(async () => true),
}));

vi.mock('expo-secure-store', () => ({
  WHEN_PASSCODE_SET_THIS_DEVICE_ONLY: 3,
  deleteItemAsync: vi.fn(async () => undefined),
  getItemAsync: vi.fn(async () => null),
  setItemAsync: vi.fn(async () => undefined),
}));

vi.mock('expo-camera', () => ({
  CameraView: 'CameraView',
  useCameraPermissions: () => [
    { granted: true },
    vi.fn(async () => ({ granted: true })),
  ],
}));

vi.mock('react-native-zeroconf', () => ({
  default: class Zeroconf {
    on = vi.fn();
    removeDeviceListeners = vi.fn();
    scan = vi.fn();
    stop = vi.fn();
  },
}));

vi.mock('expo-crypto', () => ({
  getRandomBytes: (length: number) => new Uint8Array(length),
  getRandomBytesAsync: async (length: number) => new Uint8Array(length),
  randomUUID: () => '00000000-0000-4000-8000-000000000000',
}));

describe('App', () => {
  it('exports a root component', async () => {
    const App = (await import('../App')).default;

    expect(typeof App).toBe('function');
  });
});
