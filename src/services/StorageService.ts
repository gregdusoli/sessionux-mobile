import * as SecureStore from 'expo-secure-store';

export interface Binding {
  pcId: string;
  deviceId: string;
  deviceName: string;
  serverIp: string;
  serverPort: number;
}

/**
 * Sessionux — StorageService
 * Handles secure storage of bindings and last unlock timestamps.
 * Uses Expo SecureStore for hardware-backed storage.
 * 
 * Responsibilities:
 * - Save binding (pcId, deviceId, deviceName, serverIp, serverPort)
 * - Get binding
 * - Clear binding
 * - Update last unlock timestamp
 * - Get last unlock timestamp
 */
export class StorageService {
  private static readonly BINDING_KEY = 'sessionux_binding';
  private static readonly LAST_UNLOCK_KEY = 'sessionux_lastunlock';

  static async saveBinding(binding: Binding): Promise<boolean> {
    try {
      await SecureStore.setItemAsync(
        this.BINDING_KEY,
        JSON.stringify(binding)
      );
      return true;
    } catch (error) {
      console.error('Failed to save binding:', error);
      return false;
    }
  }

  static async getBinding(): Promise<Binding | null> {
    try {
      const value = await SecureStore.getItemAsync(this.BINDING_KEY);
      if (value) {
        return JSON.parse(value);
      }
      return null;
    } catch (error) {
      console.error('Failed to get binding:', error);
      return null;
    }
  }

  static async clearBinding(): Promise<void> {
    await SecureStore.deleteItemAsync(this.BINDING_KEY);
    await SecureStore.deleteItemAsync(this.LAST_UNLOCK_KEY);
  }

  static async updateLastUnlock(pcId: string): Promise<void> {
    try {
      const existing = await this.getLastUnlockMap();
      existing[pcId] = new Date().toISOString();
      await SecureStore.setItemAsync(this.LAST_UNLOCK_KEY, JSON.stringify(existing));
    } catch (error) {
      console.error('Failed to update last unlock:', error);
    }
  }

  static async getLastUnlock(pcId: string): Promise<string | null> {
    const map = await this.getLastUnlockMap();
    return map[pcId] || null;
  }

  private static async getLastUnlockMap(): Promise<Record<string, string>> {
    try {
      const value = await SecureStore.getItemAsync(this.LAST_UNLOCK_KEY);
      if (value) {
        return JSON.parse(value);
      }
    } catch {
      // Silently fail
    }
    return {};
  }
}
