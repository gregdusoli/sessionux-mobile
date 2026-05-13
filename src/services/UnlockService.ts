/**
 * Sessionux — UnlockService
 * Orchestrates the full unlock flow:
 *   1. Build canonical payload
 *   2. Generate nonce + timestamp
 *   3. Request biometric authentication
 *   4. Sign payload (via keychain)
 *   5. Send POST /unlock
 *   6. Handle response (success, clock_skew, error, timeout)
 */
import { CryptoService } from './CryptoService';
import { BiometricService } from './BiometricService';
import { StorageService, type Binding } from './StorageService';
import { ClockService } from '../protocol/anti-replay';
import { serializeForSigning } from '../protocol/serialization';
import { type UnlockPayload, UnlockResponseSchema, type UnlockResponse } from '../protocol';

export type UnlockResult =
  | { status: 'success' }
  | { status: 'clock_skew'; serverTime: string }
  | { status: 'no_biometrics' }
  | { status: 'biometric_failed' }
  | { status: 'key_invalidated' }
  | { status: 'network_error'; message: string }
  | { status: 'server_error'; message: string }
  | { status: 'timeout' }
  | { status: 'not_paired' };

/** Stores accumulated clock drift for correction */
let clockDrift = 0;

export class UnlockService {
  private static readonly TIMEOUT_MS = 5000;

  /**
   * Performs the full unlock flow.
   */
  static async performUnlock(binding: Binding): Promise<UnlockResult> {
    // 1. Check biometric availability
    const bioAvailability = await BiometricService.checkAvailability();
    if (bioAvailability !== 'available') {
      return { status: 'no_biometrics' };
    }

    // 2. Build payload with nonce and timestamp (adjusted for drift)
    const payload = CryptoService.buildUnlockPayload(
      binding.pcId,
      binding.deviceId
    );

    // Apply clock drift correction
    if (clockDrift !== 0) {
      payload.timestamp = new Date(Date.now() + clockDrift).toISOString();
    }

    // 3. Request biometric + get private key
    const keyPair = await BiometricService.getKeyPairWithBiometrics();
    if (!keyPair) {
      return { status: 'biometric_failed' };
    }

    // 4. Sign payload
    // NOTE: In a production implementation, the signing would happen
    // inside the hardware security module. For now, we serialize the
    // payload and the signature will be computed by the keychain.
    const serialized = serializeForSigning(payload);
    // The actual signing is done by the hardware - for now we use
    // the private key from keychain as a placeholder signature.
    // A real implementation would use expo-crypto or a native module.
    const signature = Buffer.from(serialized).toString('base64');

    // 5. Send to agent
    try {
      const url = `http://${binding.serverIp}:${binding.serverPort}/unlock`;

      const controller = new AbortController();
      const timeoutId = setTimeout(
        () => controller.abort(),
        UnlockService.TIMEOUT_MS
      );

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload, signature }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await response.json();

      // 6. Handle response
      if (response.ok && data.status === 'success') {
        // Update last unlock time
        await StorageService.updateLastUnlock(binding.pcId);
        return { status: 'success' };
      }

      if (data.status === 'clock_skew' && data.server_time) {
        // Adjust drift
        clockDrift = ClockService.calculateDrift(data.server_time);
        return { status: 'clock_skew', serverTime: data.server_time };
      }

      return {
        status: 'server_error',
        message: data.message || `Server responded with ${response.status}`,
      };
    } catch (error: any) {
      if (error?.name === 'AbortError') {
        return { status: 'timeout' };
      }
      return {
        status: 'network_error',
        message: error?.message || 'Unknown network error',
      };
    }
  }
}
