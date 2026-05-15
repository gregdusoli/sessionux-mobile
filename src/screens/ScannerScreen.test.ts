import { parsePairingPayload } from './ScannerScreen';

vi.mock('react-native', () => ({
  Alert: { alert: vi.fn() },
  StyleSheet: {
    absoluteFill: {},
    create: (styles: unknown) => styles,
  },
  Text: 'Text',
  TextInput: 'TextInput',
  TouchableOpacity: 'TouchableOpacity',
  View: 'View',
}));

vi.mock('expo-camera', () => ({
  CameraView: 'CameraView',
  useCameraPermissions: () => [
    { granted: true },
    vi.fn(async () => ({ granted: true })),
  ],
}));

describe('parsePairingPayload', () => {
  const now = Date.parse('2026-05-14T12:00:00.000Z');

  const validPayload = {
    protocol_version: '1.0',
    setup_token: '11111111-1111-4111-8111-111111111111',
    pc_id: '22222222-2222-4222-8222-222222222222',
    ip: '192.168.1.10',
    port: 3917,
    expires_at: '2026-05-14T12:02:00.000Z',
  };

  it('accepts a valid non-expired Sessionux QR payload', () => {
    expect(parsePairingPayload(JSON.stringify(validPayload), now)).toEqual({
      status: 'valid',
      payload: validPayload,
    });
  });

  it('rejects malformed JSON', () => {
    expect(parsePairingPayload('{', now)).toEqual({ status: 'invalid' });
  });

  it('rejects payloads with incompatible protocol version', () => {
    expect(
      parsePairingPayload(
        JSON.stringify({ ...validPayload, protocol_version: '0.9' }),
        now
      )
    ).toEqual({ status: 'invalid' });
  });

  it('rejects expired QR payloads', () => {
    expect(
      parsePairingPayload(
        JSON.stringify({
          ...validPayload,
          expires_at: '2026-05-14T11:59:59.000Z',
        }),
        now
      )
    ).toEqual({ status: 'expired' });
  });
});
