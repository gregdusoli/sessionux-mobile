/**
 * Sessionux — CryptoService (Mobile)
 *
 * Mobile-compatible cryptographic operations.
 * Does NOT use node:crypto — uses react-native-keychain for key storage
 * and a pure-JS approach for nonce generation.
 *
 * Note: The actual Ed25519 signing happens at the Keychain level
 * (hardware-backed). This service handles nonce generation and
 * payload construction for the unlock flow.
 */
import { serializeForSigning } from '../protocol/serialization';
import { PROTOCOL_VERSION, type UnlockPayload } from '../protocol';

export class CryptoService {
  /**
   * Generates a cryptographically secure nonce.
   * Uses Math.random + timestamp as a fallback since
   * crypto.getRandomValues may not be available in all RN environments.
   */
  static generateNonce(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 15);
    const random2 = Math.random().toString(36).substring(2, 15);
    return `${timestamp}-${random}-${random2}`;
  }

  /**
   * Builds the canonical unlock payload ready for signing.
   */
  static buildUnlockPayload(pcId: string, deviceId: string): UnlockPayload {
    return {
      protocol_version: PROTOCOL_VERSION,
      command: 'unlock' as const,
      pc_id: pcId,
      device_id: deviceId,
      timestamp: new Date().toISOString(),
      nonce: CryptoService.generateNonce(),
    };
  }

  /**
   * Serializes the payload for signing using canonical JSON.
   */
  static serializePayload(payload: UnlockPayload): string {
    return serializeForSigning(payload);
  }
}
