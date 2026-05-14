import { UnlockService } from './UnlockService';

vi.mock('./BiometricService', () => ({
  BiometricService: {
    checkAvailability: vi.fn(async () => 'available'),
    getKeyPairWithBiometrics: vi.fn(async () => ({ privateKey: 'private-key' })),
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
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-14T12:00:00.000Z'));
    UnlockService.resetClockDriftForTests();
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

    const binding = {
      pcId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      serverIp: '127.0.0.1',
      serverPort: 3000,
      deviceName: 'phone',
    };

    const firstResult = await UnlockService.performUnlock(binding);
    const secondResult = await UnlockService.performUnlock(binding);

    const secondBody = JSON.parse(fetchMock.mock.calls[1]![1].body);

    expect(firstResult).toEqual({ status: 'clock_skew', serverTime });
    expect(secondResult).toEqual({ status: 'success' });
    expect(secondBody.payload.timestamp).toBe(serverTime);
  });
});
