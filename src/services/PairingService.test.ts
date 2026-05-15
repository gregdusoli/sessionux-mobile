import { PairingService } from './PairingService';
import { BiometricService } from './BiometricService';
import { StorageService } from './StorageService';
import type { PairingQrPayload } from '../protocol';

vi.mock('expo-crypto', () => ({
  randomUUID: () => '33333333-3333-4333-8333-333333333333',
}));

vi.mock('./BiometricService', () => ({
  BiometricService: {
    ensureKeyPair: vi.fn(async () => ({ publicKey: 'public-key' })),
  },
}));

vi.mock('./StorageService', () => ({
  StorageService: {
    saveBinding: vi.fn(async () => true),
  },
}));

describe('PairingService', () => {
  const qrData: PairingQrPayload = {
    protocol_version: '1.0',
    setup_token: '11111111-1111-4111-8111-111111111111',
    pc_id: '22222222-2222-4222-8222-222222222222',
    ip: '192.168.1.10',
    port: 3917,
    expires_at: '2026-05-14T12:02:00.000Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(BiometricService.ensureKeyPair).mockResolvedValue({
      publicKey: 'public-key',
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the public key and setup token, then persists the binding', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(PairingService.completePairing(qrData)).resolves.toEqual({
      status: 'success',
      binding: {
        pcId: qrData.pc_id,
        deviceId: '33333333-3333-4333-8333-333333333333',
        deviceName: 'Sessionux Mobile',
        serverIp: qrData.ip,
        serverPort: qrData.port,
      },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'http://192.168.1.10:3917/pairing/complete',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const firstFetchCall = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    const body = JSON.parse(firstFetchCall[1].body as string);
    expect(body).toEqual({
      protocol_version: '1.0',
      pc_id: qrData.pc_id,
      setup_token: qrData.setup_token,
      device_id: '33333333-3333-4333-8333-333333333333',
      public_key: 'public-key',
      device_name: 'Sessionux Mobile',
    });

    expect(StorageService.saveBinding).toHaveBeenCalledWith({
      pcId: qrData.pc_id,
      deviceId: '33333333-3333-4333-8333-333333333333',
      deviceName: 'Sessionux Mobile',
      serverIp: qrData.ip,
      serverPort: qrData.port,
    });
  });

  it('fails before network access when key creation fails', async () => {
    vi.mocked(BiometricService.ensureKeyPair).mockResolvedValue(null);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(PairingService.completePairing(qrData)).resolves.toEqual({
      status: 'key_error',
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(StorageService.saveBinding).not.toHaveBeenCalled();
  });

  it('reports server errors without persisting a binding', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        json: async () => ({ message: 'Invalid or expired setup token' }),
        ok: false,
        status: 400,
      }))
    );

    await expect(PairingService.completePairing(qrData)).resolves.toEqual({
      status: 'server_error',
      message: 'Invalid or expired setup token',
    });

    expect(StorageService.saveBinding).not.toHaveBeenCalled();
  });

  it('reports network errors without persisting a binding', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline');
      })
    );

    await expect(PairingService.completePairing(qrData)).resolves.toEqual({
      status: 'network_error',
      message: 'offline',
      url: 'http://192.168.1.10:3917/pairing/complete',
    });

    expect(StorageService.saveBinding).not.toHaveBeenCalled();
  });

  it('reports storage errors separately from network errors', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true })));
    vi.mocked(StorageService.saveBinding).mockResolvedValue(false);

    await expect(PairingService.completePairing(qrData)).resolves.toEqual({
      status: 'storage_error',
    });
  });
});
