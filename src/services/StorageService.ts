import * as Keychain from 'react-native-keychain';

export interface Binding {
  pcId: string;
  deviceId: string;
  deviceName: string;
  serverIp: string;
  serverPort: number;
}

export class StorageService {
  private static readonly BINDING_KEY = 'sessionux_binding';

  static async saveBinding(binding: Binding): Promise<boolean> {
    try {
      await Keychain.setGenericPassword(
        this.BINDING_KEY,
        JSON.stringify(binding),
        { service: 'sessionux.binding' }
      );
      return true;
    } catch (error) {
      console.error('Failed to save binding:', error);
      return false;
    }
  }

  static async getBinding(): Promise<Binding | null> {
    try {
      const credentials = await Keychain.getGenericPassword({ service: 'sessionux.binding' });
      if (credentials) {
        return JSON.parse(credentials.password);
      }
      return null;
    } catch (error) {
      console.error('Failed to get binding:', error);
      return null;
    }
  }

  static async clearBinding(): Promise<void> {
    await Keychain.resetGenericPassword({ service: 'sessionux.binding' });
    await Keychain.resetGenericPassword({ service: 'sessionux.lastunlock' });
  }

  static async updateLastUnlock(pcId: string): Promise<void> {
    try {
      const existing = await this.getLastUnlockMap();
      existing[pcId] = new Date().toISOString();
      await Keychain.setGenericPassword(
        'last_unlock',
        JSON.stringify(existing),
        { service: 'sessionux.lastunlock' }
      );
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
      const credentials = await Keychain.getGenericPassword({ service: 'sessionux.lastunlock' });
      if (credentials) {
        return JSON.parse(credentials.password);
      }
    } catch {
      // Silently fail
    }
    return {};
  }
}
