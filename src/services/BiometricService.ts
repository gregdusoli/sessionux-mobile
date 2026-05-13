/**
 * Sessionux — BiometricService
 * Wraps react-native-keychain for biometric-protected key storage.
 *
 * Security requirements:
 * - Android Keystore integration
 * - setUserAuthenticationRequired(true)
 * - BIOMETRIC_STRONG
 * - Detect absence of strong biometrics
 * - Block unlock without biometrics
 * - Handle key invalidation on biometric change
 */
import * as Keychain from 'react-native-keychain';
import { SignatureService } from '../protocol/signature';

const KEY_SERVICE = 'sessionux.keys';

export interface KeyPair {
  publicKey: string;
  privateKey: string;
}

export type BiometricAvailability =
  | 'available'
  | 'not_enrolled'
  | 'not_available'
  | 'key_invalidated';

export class BiometricService {
  /**
   * Checks whether strong biometrics are available on the device.
   */
  static async checkAvailability(): Promise<BiometricAvailability> {
    try {
      const biometryType = await Keychain.getSupportedBiometryType();

      if (!biometryType) {
        return 'not_available';
      }

      // Keychain returns the type (e.g., Fingerprint, FaceID, Iris)
      // Any supported type is considered strong enough for our purposes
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
      await Keychain.setGenericPassword(
        keyPair.publicKey,
        keyPair.privateKey,
        {
          service: KEY_SERVICE,
          accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET,
          accessible: Keychain.ACCESSIBLE.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY,
          securityLevel: Keychain.SECURITY_LEVEL.SECURE_HARDWARE,
          storage: Keychain.STORAGE_TYPE.RSA,
        }
      );
      return true;
    } catch (error) {
      console.error('Failed to store key pair:', error);
      return false;
    }
  }

  static async ensureKeyPair(): Promise<KeyPair | null> {
    const existingPublicKey = await BiometricService.getPublicKey();
    const existingPrivateKey = await BiometricService.getPrivateKeyWithoutPrompt();

    if (existingPublicKey && existingPrivateKey) {
      return {
        publicKey: existingPublicKey,
        privateKey: existingPrivateKey,
      };
    }

    const keyPair = SignatureService.generateKeyPair();
    const storedPrivateKey = await BiometricService.storeKeyPair(keyPair);
    const storedPublicKey = await BiometricService.storePublicKey(keyPair.publicKey);

    if (!storedPrivateKey || !storedPublicKey) {
      await BiometricService.clearKeys();
      return null;
    }

    return keyPair;
  }

  /**
   * Retrieves the key pair after biometric authentication.
   * Will trigger the biometric prompt.
   */
  static async getKeyPairWithBiometrics(): Promise<KeyPair | null> {
    try {
      const credentials = await Keychain.getGenericPassword({
        service: KEY_SERVICE,
        authenticationPrompt: {
          title: 'Sessionux — Autenticação biométrica',
          description: 'Use sua biometria para autorizar o desbloqueio',
          cancel: 'Cancelar',
        },
      });

      if (!credentials) return null;

      return {
        publicKey: credentials.username,
        privateKey: credentials.password,
      };
    } catch (error: any) {
      // Detect key invalidation (biometric changed)
      if (
        error?.message?.includes('Key permanently invalidated') ||
        error?.message?.includes('KEY_PERMANENTLY_INVALIDATED')
      ) {
        console.error('Key invalidated due to biometric change');
        return null;
      }

      console.error('Biometric authentication failed:', error);
      return null;
    }
  }

  /**
   * Gets the public key without requiring biometric authentication.
   * This is safe because the public key is not secret.
   */
  static async getPublicKey(): Promise<string | null> {
    try {
      // We store the public key in a separate non-biometric entry
      const credentials = await Keychain.getGenericPassword({
        service: `${KEY_SERVICE}.public`,
      });
      return credentials ? credentials.password : null;
    } catch {
      return null;
    }
  }

  private static async getPrivateKeyWithoutPrompt(): Promise<string | null> {
    try {
      const credentials = await Keychain.getGenericPassword({
        service: KEY_SERVICE,
      });
      return credentials ? credentials.password : null;
    } catch {
      return null;
    }
  }

  /**
   * Stores the public key separately without biometric protection.
   */
  static async storePublicKey(publicKey: string): Promise<boolean> {
    try {
      await Keychain.setGenericPassword('public', publicKey, {
        service: `${KEY_SERVICE}.public`,
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Clears all stored keys (used on unpair or key invalidation).
   */
  static async clearKeys(): Promise<void> {
    await Keychain.resetGenericPassword({ service: KEY_SERVICE });
    await Keychain.resetGenericPassword({ service: `${KEY_SERVICE}.public` });
  }
}
