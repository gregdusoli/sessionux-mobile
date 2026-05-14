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

vi.mock('react-native-keychain', () => ({
  ACCESS_CONTROL: { BIOMETRY_CURRENT_SET: 'BIOMETRY_CURRENT_SET' },
  ACCESSIBLE: { WHEN_PASSCODE_SET_THIS_DEVICE_ONLY: 'WHEN_PASSCODE_SET_THIS_DEVICE_ONLY' },
  SECURITY_LEVEL: { SECURE_HARDWARE: 'SECURE_HARDWARE' },
  STORAGE_TYPE: { RSA: 'RSA' },
  getSupportedBiometryType: vi.fn(async () => 'Fingerprint'),
  getGenericPassword: vi.fn(async () => false),
  resetGenericPassword: vi.fn(async () => true),
  setGenericPassword: vi.fn(async () => true),
}));

vi.mock('react-native-vision-camera', () => ({
  Camera: 'Camera',
  useCameraDevice: () => ({ id: 'back' }),
  useCameraPermission: () => ({
    hasPermission: true,
    requestPermission: vi.fn(async () => true),
  }),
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
  getRandomBytesAsync: async (length: number) => new Uint8Array(length),
  randomUUID: () => '00000000-0000-4000-8000-000000000000',
}));

describe('App', () => {
  it('exports a root component', async () => {
    const App = (await import('../App')).default;

    expect(typeof App).toBe('function');
  });
});
