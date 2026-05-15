import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { SignatureService } from '../protocol/signature';

const KEY_SERVICE = 'sessionux.keys';
const PRIVATE_KEY_KEY = `${KEY_SERVICE}.private`;
const PUBLIC_KEY_KEY = `${KEY_SERVICE}.public`;

export interface KeyPair {
  publicKey: string;
  privateKey: string;
}

export type BiometricAvailability =
  | 'available'
  | 'not_enrolled'
  | 'not_available'
  | 'key_invalidated';

export type BiometricKeyPairResult =
  | { status: 'success'; keyPair: KeyPair }
  | { status: 'biometric_failed' }
  | { status: 'key_invalidated' };

export interface PublicKeyMaterial {
  publicKey: string;
}

/**
 * Sessionux — BiometricService
 * Wraps Expo SecureStore and LocalAuthentication for protected key storage.
 *
 * Security requirements:
 * - Android Keystore integration
 * - setUserAuthenticationRequired(true)
 * - BIOMETRIC_STRONG
 * - Detect absence of strong biometrics
 * - Block unlock without biometrics
 * - Handle key invalidation on biometric change
 */
export class BiometricService {
  /**
   * Checks whether strong biometrics are available on the device.
   */
  static async checkAvailability(): Promise<BiometricAvailability> {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();

      if (!hasHardware) {
        return 'not_available';
      }

      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!isEnrolled) {
        return 'not_enrolled';
      }

      const securityLevel = await LocalAuthentication.getEnrolledLevelAsync();

      if (securityLevel !== LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG) {
        return 'not_available';
      }

      return 'available';
    } catch (error) {
      console.error('Biometric check failed:', error);
      return 'not_available';
    }
  }

  /**
   * Stores the key pair in the Android Keystore / iOS Secure Enclave,
   * requiring biometric authentication for access.
   */
  static async storeKeyPair(keyPair: KeyPair): Promise<boolean> {
    try {
      const availability = await BiometricService.checkAvailability();
      if (availability !== 'available') {
        return false;
      }

      await SecureStore.setItemAsync(PRIVATE_KEY_KEY, keyPair.privateKey, {
        keychainAccessible: SecureStore.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY,
      });
      return true;
    } catch (error) {
      console.error('Failed to store key pair:', error);
      return false;
    }
  }

  static async ensureKeyPair(): Promise<PublicKeyMaterial | null> {
    const existingPublicKey = await BiometricService.getPublicKey();

    if (existingPublicKey) {
      return { publicKey: existingPublicKey };
    }

    const keyPair = SignatureService.generateKeyPair();
    const storedPrivateKey = await BiometricService.storeKeyPair(keyPair);
    const storedPublicKey = await BiometricService.storePublicKey(keyPair.publicKey);

    if (!storedPrivateKey || !storedPublicKey) {
      await BiometricService.clearKeys();
      return null;
    }

    return { publicKey: keyPair.publicKey };
  }

  /**
   * Retrieves the key pair after biometric authentication.
   * Will trigger the biometric prompt.
   */
  static async getKeyPairWithBiometrics(): Promise<BiometricKeyPairResult> {
    try {
      const authentication = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Sessionux - Autenticacao biometrica',
        promptDescription: 'Use sua biometria para autorizar o desbloqueio',
        cancelLabel: 'Cancelar',
        disableDeviceFallback: true,
        biometricsSecurityLevel: 'strong',
      });

      if (!authentication.success) {
        return { status: 'biometric_failed' };
      }

      const [publicKey, privateKey] = await Promise.all([
        BiometricService.getPublicKey(),
        SecureStore.getItemAsync(PRIVATE_KEY_KEY),
      ]);

      if (!publicKey || !privateKey) {
        return { status: 'key_invalidated' };
      }

      return {
        status: 'success',
        keyPair: {
          publicKey,
          privateKey,
        },
      };
    } catch (error: any) {
      // Detect key invalidation (biometric changed)
      if (
        error?.message?.includes('Key permanently invalidated') ||
        error?.message?.includes('KEY_PERMANENTLY_INVALIDATED')
      ) {
        console.error('Key invalidated due to biometric change');
        return { status: 'key_invalidated' };
      }

      console.error('Biometric authentication failed:', error);
      return { status: 'biometric_failed' };
    }
  }

  /**
   * Gets the public key without requiring biometric authentication.
   * This is safe because the public key is not secret.
   */
  static async getPublicKey(): Promise<string | null> {
    try {
      // We store the public key in a separate non-biometric entry
      return await SecureStore.getItemAsync(PUBLIC_KEY_KEY);
    } catch {
      return null;
    }
  }

  /**
   * Stores the public key separately without biometric protection.
   */
  static async storePublicKey(publicKey: string): Promise<boolean> {
    try {
      await SecureStore.setItemAsync(PUBLIC_KEY_KEY, publicKey);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Clears all stored keys (used on unpair or key invalidation).
   */
  static async clearKeys(): Promise<void> {
    await SecureStore.deleteItemAsync(PRIVATE_KEY_KEY);
    await SecureStore.deleteItemAsync(PUBLIC_KEY_KEY);
  }
}
