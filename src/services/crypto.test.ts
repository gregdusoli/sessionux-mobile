/**
 * Sessionux — Smoke tests for CryptoService
 */
import { describe, it, expect } from 'vitest';
import { CryptoService } from '../services/CryptoService';

describe('CryptoService', () => {
  it('should generate unique nonces', () => {
    const nonce1 = CryptoService.generateNonce();
    const nonce2 = CryptoService.generateNonce();

    expect(nonce1).toBeTruthy();
    expect(nonce2).toBeTruthy();
    expect(nonce1).not.toBe(nonce2);
  });

  it('should build a valid unlock payload', () => {
    const payload = CryptoService.buildUnlockPayload('pc-123', 'device-456');

    expect(payload.protocol_version).toBe('1.0');
    expect(payload.command).toBe('unlock');
    expect(payload.pc_id).toBe('pc-123');
    expect(payload.device_id).toBe('device-456');
    expect(payload.timestamp).toBeTruthy();
    expect(payload.nonce).toBeTruthy();
  });

  it('should serialize payload deterministically', () => {
    const payload = CryptoService.buildUnlockPayload('pc-123', 'device-456');
    const serialized1 = CryptoService.serializePayload(payload);
    const serialized2 = CryptoService.serializePayload(payload);

    expect(serialized1).toBe(serialized2);
  });

  it('payload nonce should differ between calls', () => {
    const p1 = CryptoService.buildUnlockPayload('pc-123', 'device-456');
    const p2 = CryptoService.buildUnlockPayload('pc-123', 'device-456');

    expect(p1.nonce).not.toBe(p2.nonce);
  });
});
