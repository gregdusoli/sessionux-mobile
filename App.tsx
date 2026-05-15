import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet } from 'react-native';
import { ThemeProvider, useTheme } from './src/theme';
import { HomeScreen } from './src/screens/HomeScreen';
import { ScannerScreen } from './src/screens/ScannerScreen';
import { Alert } from 'react-native';
import { PairingService } from './src/services/PairingService';
import type { PairingQrPayload } from './src/protocol';

type Screen = 'home' | 'scanner';

/**
 * Sessionux Mobile — Root Application
 * Navigation: simple stack-like approach using state (no external nav library required yet).
 * Wraps everything in ThemeProvider for dark/light mode support.
 */
function AppContent() {
  const { theme, scheme } = useTheme();
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const [homeKey, setHomeKey] = useState(0); // force re-render on pairing

  const handlePairSuccess = async (qrData: PairingQrPayload) => {
    setCurrentScreen('home');

    const result = await PairingService.completePairing(qrData);

    switch (result.status) {
      case 'success':
        setHomeKey((k) => k + 1); // force HomeScreen to reload
        Alert.alert('Sucesso', 'Dispositivo pareado com sucesso!');
        break;

      case 'key_error':
        Alert.alert(
          'Erro',
          'Não foi possível criar a chave de segurança deste dispositivo.'
        );
        break;

      case 'storage_error':
        Alert.alert(
          'Erro',
          'Não foi possível salvar o pareamento neste dispositivo.'
        );
        break;

      case 'server_error':
        Alert.alert(
          'Erro',
          result.message ||
          'Falha ao completar o pareamento. Token inválido ou servidor inacessível.'
        );
        break;

      case 'network_error':
        Alert.alert(
          'Erro de rede',
          `Não foi possível conectar ao Desktop Agent em ${result.url}.\n\nDetalhe: ${result.message}`
        );
        break;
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
