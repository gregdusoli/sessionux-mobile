import { CryptoService } from './CryptoService';
import { BiometricService } from './BiometricService';
import { StorageService, type Binding } from './StorageService';
import { ClockService } from '../protocol/anti-replay';
import { SignatureService } from '../protocol/signature';

export type UnlockResult =
  | { status: 'success' }
  | { status: 'clock_skew'; serverTime: string }
  | { status: 'no_biometrics' }
  | { status: 'biometric_failed' }
  | { status: 'key_invalidated' }
  | { status: 'invalid_signature' }
  | { status: 'network_error'; message: string }
  | { status: 'server_error'; message: string }
  | { status: 'timeout' }
  | { status: 'not_paired' };

/** Stores accumulated clock drift for correction */
let clockDrift = 0;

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
export class UnlockService {
  private static readonly TIMEOUT_MS = 5000;

  static resetClockDriftForTests(): void {
    clockDrift = 0;
  }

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
    const payload = await CryptoService.buildUnlockPayload(
      binding.pcId,
      binding.deviceId
    );

    // Apply clock drift correction
    if (clockDrift !== 0) {
      payload.timestamp = new Date(Date.now() + clockDrift).toISOString();
    }

    // 3. Request biometric + get private key
    const keyPairResult = await BiometricService.getKeyPairWithBiometrics();
    if (keyPairResult.status === 'key_invalidated') {
      await BiometricService.clearKeys();
      return { status: 'key_invalidated' };
    }

    if (keyPairResult.status !== 'success') {
      return { status: keyPairResult.status };
    }

    // 4. Sign payload
    const signature = SignatureService.signPayload(
      payload,
      keyPairResult.keyPair.privateKey
    );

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

      if (response.status === 401 && data.error_code === 'INVALID_SIGNATURE') {
        return { status: 'invalid_signature' };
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
