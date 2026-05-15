import * as ed25519 from '@noble/ed25519';
import * as Crypto from 'expo-crypto';
import { sha512 } from '@noble/hashes/sha2.js';
import { serializeForSigning } from './serialization';
import { base64UrlToBytes, bytesToBase64Url } from './encoding';

ed25519.hashes.sha512 = sha512;

export class SignatureService {
  /**
   * Generates a new Ed25519 key pair.
   * Returns Base64URL encoded raw Ed25519 keys.
   */
  static generateKeyPair() {
    const privateKey = Crypto.getRandomBytes(32);
    const publicKey = ed25519.getPublicKey(privateKey);

    return {
      publicKey: bytesToBase64Url(publicKey),
      privateKey: bytesToBase64Url(privateKey),
    };
  }

  /**
   * Signs a payload using a private key.
   * Private key must be a Base64URL encoded raw Ed25519 secret key seed.
   */
  static signPayload(payload: any, privateKeyBase64Url: string): string {
    const data = new TextEncoder().encode(serializeForSigning(payload));
    const signature = ed25519.sign(data, base64UrlToBytes(privateKeyBase64Url));
    return bytesToBase64Url(signature);
  }

  /**
   * Verifies a signature using a public key.
   * Public key must be a Base64URL encoded raw Ed25519 public key.
   */
  static verifySignature(payload: any, signatureBase64: string, publicKeyBase64Url: string): boolean {
    try {
      const data = new TextEncoder().encode(serializeForSigning(payload));
      return ed25519.verify(
        base64UrlToBytes(signatureBase64),
        data,
        base64UrlToBytes(publicKeyBase64Url)
      );
    } catch (err) {
      console.error('Signature verification failed:', err);
      return false;
    }
  }
}
