import { serializeForSigning } from '../protocol/serialization';
import { PROTOCOL_VERSION, type UnlockPayload } from '../protocol';
import { bytesToBase64Url } from '../protocol/encoding';
import * as Crypto from 'expo-crypto';

/**
 * Sessionux — CryptoService (Mobile)
 *
 * Mobile-compatible cryptographic operations.
 * Does NOT use node:crypto - key storage is handled by BiometricService
 * and Expo Crypto for CSPRNG bytes.
 *
 * This service handles nonce generation and payload construction for the
 * unlock flow.
 */
export class CryptoService {
  /**
   * Generates a cryptographically secure nonce.
   */
  static async generateNonce(): Promise<string> {
    const bytes = await Crypto.getRandomBytesAsync(32);
    return bytesToBase64Url(bytes);
  }

  /**
   * Builds the canonical unlock payload ready for signing.
   */
  static async buildUnlockPayload(pcId: string, deviceId: string): Promise<UnlockPayload> {
    return {
      protocol_version: PROTOCOL_VERSION,
      command: 'unlock' as const,
      pc_id: pcId,
      device_id: deviceId,
      timestamp: new Date().toISOString(),
      nonce: await CryptoService.generateNonce(),
    };
  }

  /**
   * Serializes the payload for signing using canonical JSON.
   */
  static serializePayload(payload: UnlockPayload): string {
    return serializeForSigning(payload);
  }
}
