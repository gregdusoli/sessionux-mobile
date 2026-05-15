import * as Crypto from 'expo-crypto';
import { PROTOCOL_VERSION, type PairingQrPayload } from '../protocol';
import { BiometricService } from './BiometricService';
import { StorageService, type Binding } from './StorageService';

export type PairingResult =
  | { status: 'success'; binding: Binding }
  | { status: 'key_error' }
  | { status: 'storage_error' }
  | { status: 'server_error'; message?: string }
  | { status: 'network_error'; message: string; url: string };

/**
 * Sessionux — PairingService
 * Handles the pairing UX flow.
 * 
 * Responsibilities:
 * - Complete pairing with Agent (POST /pairing/complete)
 * - Generate device ID
 * - Get public key from BiometricService
 * - Save binding to StorageService
 * - Handle errors (network, server, biometric, storage)
 */
export class PairingService {
  static async completePairing(
    qrData: PairingQrPayload,
    deviceName = 'Sessionux Mobile'
  ): Promise<PairingResult> {
    const url = `http://${qrData.ip}:${qrData.port}/pairing/complete`;
    let keyPair;

    try {
      keyPair = await BiometricService.ensureKeyPair();
    } catch (error) {
      console.error('Pairing key setup failed:', error);
      return { status: 'key_error' };
    }

    if (!keyPair) {
      return { status: 'key_error' };
    }

    try {
      const deviceId = Crypto.randomUUID();
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          protocol_version: PROTOCOL_VERSION,
          pc_id: qrData.pc_id,
          setup_token: qrData.setup_token,
          device_id: deviceId,
          public_key: keyPair.publicKey,
          device_name: deviceName,
        }),
      });

      if (!response.ok) {
        let message: string | undefined;
        try {
          const data = await response.json();
          message = data?.message;
        } catch {
          message = `HTTP ${response.status}`;
        }
        return message
          ? { status: 'server_error', message }
          : { status: 'server_error' };
      }

      const binding: Binding = {
        pcId: qrData.pc_id,
        deviceId,
        deviceName,
        serverIp: qrData.ip,
        serverPort: qrData.port,
      };

      const stored = await StorageService.saveBinding(binding);
      if (!stored) {
        return { status: 'storage_error' };
      }

      return { status: 'success', binding };
    } catch (error: any) {
      const message =
        error?.message ||
        (typeof error === 'string' ? error : 'Erro de rede desconhecido');
      console.error('Pairing network request failed:', { url, message, error });
      return { status: 'network_error', message, url };
    }
  }
}
