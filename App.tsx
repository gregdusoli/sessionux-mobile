import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { ScannerScreen } from './src/screens/ScannerScreen';
import { StorageService, Binding } from './src/services/StorageService';
import { PROTOCOL_VERSION } from './src/protocol';

export default function App() {
  const [isPairing, setIsPairing] = useState(false);
  const [binding, setBinding] = useState<Binding | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadBinding();
  }, []);

  async function loadBinding() {
    const saved = await StorageService.getBinding();
    setBinding(saved);
    setIsLoading(false);
  }

  const handlePairSuccess = async (qrData: any) => {
    setIsPairing(false);
    setIsLoading(true);

    // Simulate network request to complete pairing
    try {
      // In a real app, we would POST to qrData.ip:qrData.port/pairing/complete
      const mockSuccess = true; 

      if (mockSuccess) {
        const newBinding: Binding = {
          pcId: qrData.pc_id,
          deviceId: 'mobile-123', // Generated or from device info
          deviceName: 'My Phone',
          serverIp: qrData.ip,
          serverPort: qrData.port,
        };
        await StorageService.saveBinding(newBinding);
        setBinding(newBinding);
        Alert.alert('Success', 'Phone successfully paired with ' + qrData.ip);
      } else {
        Alert.alert('Error', 'Failed to complete pairing. Invalid token or server unreachable.');
      }
    } catch (err) {
      Alert.alert('Network Error', 'Could not connect to the Desktop Agent. Check if both devices are on the same Wi-Fi.');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  if (isPairing) {
    return <ScannerScreen onPairSuccess={handlePairSuccess} onCancel={() => setIsPairing(false)} />;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sessionux</Text>
      
      {binding ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Paired with PC</Text>
          <Text style={styles.cardText}>ID: {binding.pcId.substring(0, 8)}...</Text>
          <Text style={styles.cardText}>IP: {binding.serverIp}</Text>
          <TouchableOpacity 
            style={[styles.button, { backgroundColor: '#ef4444', marginTop: 24 }]} 
            onPress={async () => {
              await StorageService.clearBinding();
              setBinding(null);
            }}
          >
            <Text style={styles.buttonText}>Unpair Device</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.subtitle}>No PC paired yet.</Text>
          <TouchableOpacity style={styles.button} onPress={() => setIsPairing(true)}>
            <Text style={styles.buttonText}>Pair with Desktop Agent</Text>
          </TouchableOpacity>
        </View>
      )}

      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: '#101419',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    color: '#ffffff',
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 40,
  },
  subtitle: {
    color: '#9aa8b5',
    fontSize: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  cardTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  cardText: {
    color: '#9aa8b5',
    fontSize: 14,
    marginBottom: 4,
  },
  button: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

