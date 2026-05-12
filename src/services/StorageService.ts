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
  }
}
