/**
 * Sessionux Mobile — Root Application
 * Navigation: simple stack-like approach using state (no external nav library required yet).
 * Wraps everything in ThemeProvider for dark/light mode support.
 */
import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet } from 'react-native';
import { ThemeProvider, useTheme } from './src/theme';
import { HomeScreen } from './src/screens/HomeScreen';
import { ScannerScreen } from './src/screens/ScannerScreen';
import { StorageService, type Binding } from './src/services/StorageService';
import { Alert } from 'react-native';
import { PROTOCOL_VERSION } from './src/protocol';

type Screen = 'home' | 'scanner';

function AppContent() {
  const { theme, scheme } = useTheme();
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const [homeKey, setHomeKey] = useState(0); // force re-render on pairing

  const handlePairSuccess = async (qrData: any) => {
    setCurrentScreen('home');

    try {
      const response = await fetch(
        `http://${qrData.ip}:${qrData.port}/pairing/complete`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            protocol_version: PROTOCOL_VERSION,
            pc_id: qrData.pc_id,
            setup_token: qrData.setup_token,
            device_id: `mobile-${Date.now().toString(36)}`,
            public_key: 'placeholder-key', // Will be replaced with real Ed25519 key
            device_name: 'Sessionux Mobile',
          }),
        }
      );

      if (response.ok) {
        const newBinding: Binding = {
          pcId: qrData.pc_id,
          deviceId: `mobile-${Date.now().toString(36)}`,
          deviceName: 'Sessionux Mobile',
          serverIp: qrData.ip,
          serverPort: qrData.port,
        };
        await StorageService.saveBinding(newBinding);
        setHomeKey((k) => k + 1); // force HomeScreen to reload
        Alert.alert('Sucesso', 'Dispositivo pareado com sucesso!');
      } else {
        Alert.alert('Erro', 'Falha ao completar o pareamento. Token inválido ou servidor inacessível.');
      }
    } catch (err) {
      Alert.alert(
        'Erro de rede',
        'Não foi possível conectar ao Desktop Agent. Verifique se ambos os dispositivos estão na mesma rede Wi-Fi.'
      );
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      {currentScreen === 'home' && (
        <HomeScreen
          key={homeKey}
          onNavigateToPairing={() => setCurrentScreen('scanner')}
        />
      )}

      {currentScreen === 'scanner' && (
        <ScannerScreen
          onPairSuccess={handlePairSuccess}
          onCancel={() => setCurrentScreen('home')}
        />
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
