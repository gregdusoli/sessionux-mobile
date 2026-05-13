/**
 * Sessionux — Smoke tests for CryptoService
 */
import { CryptoService } from '../services/CryptoService';

vi.mock('expo-crypto', () => ({
  getRandomBytesAsync: async (length: number) => {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return bytes;
  },
  randomUUID: () => crypto.randomUUID(),
}));

describe('CryptoService', () => {
  it('should generate unique nonces', async () => {
    const nonce1 = await CryptoService.generateNonce();
    const nonce2 = await CryptoService.generateNonce();

    expect(nonce1).toBeTruthy();
    expect(nonce2).toBeTruthy();
    expect(nonce1).not.toBe(nonce2);
  });

  it('should build a valid unlock payload', async () => {
    const payload = await CryptoService.buildUnlockPayload('pc-123', 'device-456');

    expect(payload.protocol_version).toBe('1.0');
    expect(payload.command).toBe('unlock');
    expect(payload.pc_id).toBe('pc-123');
    expect(payload.device_id).toBe('device-456');
    expect(payload.timestamp).toBeTruthy();
    expect(payload.nonce).toBeTruthy();
  });

  it('should serialize payload deterministically', async () => {
    const payload = await CryptoService.buildUnlockPayload('pc-123', 'device-456');
    const serialized1 = CryptoService.serializePayload(payload);
    const serialized2 = CryptoService.serializePayload(payload);

    expect(serialized1).toBe(serialized2);
  });

  it('payload nonce should differ between calls', async () => {
    const p1 = await CryptoService.buildUnlockPayload('pc-123', 'device-456');
    const p2 = await CryptoService.buildUnlockPayload('pc-123', 'device-456');

    expect(p1.nonce).not.toBe(p2.nonce);
  });
});
