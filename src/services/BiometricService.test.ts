import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { BiometricService } from './BiometricService';

vi.mock('expo-local-authentication', () => ({
  SecurityLevel: {
    NONE: 0,
    SECRET: 1,
    BIOMETRIC_WEAK: 2,
    BIOMETRIC_STRONG: 3,
  },
  authenticateAsync: vi.fn(async () => ({ success: true })),
  getEnrolledLevelAsync: vi.fn(async () => 3),
  hasHardwareAsync: vi.fn(async () => true),
  isEnrolledAsync: vi.fn(async () => true),
}));

vi.mock('expo-crypto', () => ({
  getRandomBytes: (length: number) =>
    Uint8Array.from({ length }, (_value, index) => index + 1),
}));

vi.mock('expo-secure-store', () => ({
  WHEN_PASSCODE_SET_THIS_DEVICE_ONLY: 3,
  deleteItemAsync: vi.fn(async () => undefined),
  getItemAsync: vi.fn(async () => null),
  setItemAsync: vi.fn(async () => undefined),
}));

const localAuthMock = vi.mocked(LocalAuthentication);
const secureStoreMock = vi.mocked(SecureStore);

describe('BiometricService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localAuthMock.authenticateAsync.mockResolvedValue({ success: true });
    localAuthMock.getEnrolledLevelAsync.mockResolvedValue(
      LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG
    );
    localAuthMock.hasHardwareAsync.mockResolvedValue(true);
    localAuthMock.isEnrolledAsync.mockResolvedValue(true);
    secureStoreMock.getItemAsync.mockResolvedValue(null);
    secureStoreMock.setItemAsync.mockResolvedValue(undefined);
  });

  it('requires biometric hardware, enrollment and strong biometric level', async () => {
    await expect(BiometricService.checkAvailability()).resolves.toBe('available');

    expect(localAuthMock.hasHardwareAsync).toHaveBeenCalled();
    expect(localAuthMock.isEnrolledAsync).toHaveBeenCalled();
    expect(localAuthMock.getEnrolledLevelAsync).toHaveBeenCalled();
  });

  it('rejects devices without biometric hardware', async () => {
    localAuthMock.hasHardwareAsync.mockResolvedValue(false);

    await expect(BiometricService.checkAvailability()).resolves.toBe(
      'not_available'
    );
  });

  it('rejects devices without enrolled biometrics', async () => {
    localAuthMock.isEnrolledAsync.mockResolvedValue(false);

    await expect(BiometricService.checkAvailability()).resolves.toBe(
      'not_enrolled'
    );
  });

  it('rejects devices without strong biometrics', async () => {
    localAuthMock.getEnrolledLevelAsync.mockResolvedValue(
      LocalAuthentication.SecurityLevel.BIOMETRIC_WEAK
    );

    await expect(BiometricService.checkAvailability()).resolves.toBe(
      'not_available'
    );
  });

  it('stores the private key in SecureStore', async () => {
    await expect(
      BiometricService.storeKeyPair({
        publicKey: 'public-key',
        privateKey: 'private-key',
      })
    ).resolves.toBe(true);

    expect(secureStoreMock.setItemAsync).toHaveBeenCalledWith(
      'sessionux.keys.private',
      'private-key',
      expect.objectContaining({
        keychainAccessible: SecureStore.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY,
      })
    );
  });

  it('does not store keys when strong biometrics are unavailable', async () => {
    localAuthMock.getEnrolledLevelAsync.mockResolvedValue(
      LocalAuthentication.SecurityLevel.BIOMETRIC_WEAK
    );

    await expect(
      BiometricService.storeKeyPair({
        publicKey: 'public-key',
        privateKey: 'private-key',
      })
    ).resolves.toBe(false);

    expect(secureStoreMock.setItemAsync).not.toHaveBeenCalled();
  });

  it('requires biometric authentication before retrieving the private key', async () => {
    secureStoreMock.getItemAsync.mockImplementation(async (key) => {
      if (key === 'sessionux.keys.public') {
        return 'public-key';
      }
      if (key === 'sessionux.keys.private') {
        return 'private-key';
      }
      return null;
    });

    await expect(BiometricService.getKeyPairWithBiometrics()).resolves.toEqual({
      status: 'success',
      keyPair: {
        publicKey: 'public-key',
        privateKey: 'private-key',
      },
    });

    expect(localAuthMock.authenticateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        biometricsSecurityLevel: 'strong',
        disableDeviceFallback: true,
      })
    );
  });

  it('reports biometric failure when authentication is cancelled', async () => {
    localAuthMock.authenticateAsync.mockResolvedValue({
      success: false,
      error: 'user_cancel',
    });

    await expect(BiometricService.getKeyPairWithBiometrics()).resolves.toEqual({
      status: 'biometric_failed',
    });
  });

  it('reports key invalidation when stored key material is missing', async () => {
    secureStoreMock.getItemAsync.mockResolvedValue(null);

    await expect(BiometricService.getKeyPairWithBiometrics()).resolves.toEqual({
      status: 'key_invalidated',
    });
  });
});
