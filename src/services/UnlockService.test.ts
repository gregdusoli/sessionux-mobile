import { UnlockService } from './UnlockService';
import { BiometricService } from './BiometricService';

vi.mock('./BiometricService', () => ({
  BiometricService: {
    checkAvailability: vi.fn(async () => 'available'),
    clearKeys: vi.fn(async () => undefined),
    getKeyPairWithBiometrics: vi.fn(async () => ({
      status: 'success',
      keyPair: { privateKey: 'private-key', publicKey: 'public-key' },
    })),
  },
}));

vi.mock('./CryptoService', () => ({
  CryptoService: {
    buildUnlockPayload: vi.fn(async (pcId: string, deviceId: string) => ({
      protocol_version: '1.0',
      command: 'unlock',
      pc_id: pcId,
      device_id: deviceId,
      timestamp: new Date().toISOString(),
      nonce: crypto.randomUUID(),
    })),
  },
}));

vi.mock('./StorageService', () => ({
  StorageService: {
    updateLastUnlock: vi.fn(async () => undefined),
  },
}));

vi.mock('../protocol/signature', () => ({
  SignatureService: {
    signPayload: vi.fn(() => 'signature'),
  },
}));

describe('UnlockService', () => {
  const binding = {
    pcId: crypto.randomUUID(),
    deviceId: crypto.randomUUID(),
    serverIp: '127.0.0.1',
    serverPort: 3000,
    deviceName: 'phone',
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-14T12:00:00.000Z'));
    UnlockService.resetClockDriftForTests();
    vi.mocked(BiometricService.checkAvailability).mockResolvedValue('available');
    vi.mocked(BiometricService.getKeyPairWithBiometrics).mockResolvedValue({
      status: 'success',
      keyPair: { privateKey: 'private-key', publicKey: 'public-key' },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('retries with timestamp adjusted after a clock skew response', async () => {
    const serverTime = '2026-05-14T12:00:10.000Z';
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ status: 'clock_skew', server_time: serverTime }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ status: 'success' }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const firstResult = await UnlockService.performUnlock(binding);
    const secondResult = await UnlockService.performUnlock(binding);

    const secondBody = JSON.parse(fetchMock.mock.calls[1]![1].body);

    expect(firstResult).toEqual({ status: 'clock_skew', serverTime });
    expect(secondResult).toEqual({ status: 'success' });
    expect(secondBody.payload.timestamp).toBe(serverTime);
  });

  it('blocks unlock before network access when strong biometrics are unavailable', async () => {
    vi.mocked(BiometricService.checkAvailability).mockResolvedValue(
      'not_available'
    );
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(UnlockService.performUnlock(binding)).resolves.toEqual({
      status: 'no_biometrics',
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('clears local keys when biometric enrollment invalidates the key', async () => {
    vi.mocked(BiometricService.getKeyPairWithBiometrics).mockResolvedValue({
      status: 'key_invalidated',
    });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(UnlockService.performUnlock(binding)).resolves.toEqual({
      status: 'key_invalidated',
    });

    expect(BiometricService.clearKeys).toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps Agent invalid signature responses to a specific result', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 401,
        json: async () => ({
          error_code: 'INVALID_SIGNATURE',
          message: 'Invalid signature',
          protocol_version: '1.0',
        }),
      }))
    );

    await expect(UnlockService.performUnlock(binding)).resolves.toEqual({
      status: 'invalid_signature',
    });
  });
});
