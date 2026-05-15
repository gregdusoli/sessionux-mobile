import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, Alert, TouchableOpacity, TextInput } from 'react-native';
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from 'expo-camera';
import { PairingQrPayloadSchema, type PairingQrPayload } from '../protocol';

export type PairingPayloadParseResult =
  | { status: 'valid'; payload: PairingQrPayload }
  | { status: 'expired' }
  | { status: 'invalid' };

export function parsePairingPayload(
  value: string,
  now = Date.now()
): PairingPayloadParseResult {
  try {
    const parsed = PairingQrPayloadSchema.parse(JSON.parse(value || '{}'));

    if (new Date(parsed.expires_at).getTime() <= now) {
      return { status: 'expired' };
    }

    return { status: 'valid', payload: parsed };
  } catch (_err) {
    return { status: 'invalid' };
  }
}

export const ScannerScreen = ({ onPairSuccess, onCancel }: { 
  onPairSuccess: (data: any) => void;
  onCancel: () => void;
}) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [isScanning, setIsScanning] = useState(true);
  const [manualPayload, setManualPayload] = useState('');

  useEffect(() => {
    if (permission && !permission.granted) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  function handlePairingPayload(value: string) {
    if (!isScanning) {
      return;
    }

    const result = parsePairingPayload(value);

    if (result.status === 'expired') {
      Alert.alert('QR Code expirado', 'Gere um novo código no Desktop Agent.');
      setIsScanning(true);
      return;
    }

    if (result.status === 'invalid') {
      Alert.alert('QR Code inválido', 'Este QR Code não é um código Sessionux válido.');
      setIsScanning(true);
      return;
    }

    setIsScanning(false);
    onPairSuccess(result.payload);
  }

  function handleBarcodeScanned(result: BarcodeScanningResult) {
    handlePairingPayload(result.data);
  }

  if (!permission?.granted) {
    return (
      <View style={styles.centered}>
        <Text>Camera permission is required to scan QR codes.</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={isScanning ? handleBarcodeScanned : undefined}
      />
      <View style={styles.overlay}>
        <View style={styles.scannerFrame} />
        <Text style={styles.hint}>Aponte a câmera para o QR Code no Desktop Agent</Text>
        <TextInput
          style={styles.manualInput}
          placeholder="Ou cole o payload do QR para teste"
          placeholderTextColor="rgba(255,255,255,0.6)"
          value={manualPayload}
          onChangeText={setManualPayload}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity
          style={styles.button}
          onPress={() => handlePairingPayload(manualPayload)}
        >
          <Text style={styles.buttonText}>Validar payload</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
          <Text style={styles.buttonText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannerFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: '#3b82f6',
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  hint: {
    color: 'white',
    marginTop: 24,
    fontSize: 16,
    textAlign: 'center',
  },
  manualInput: {
    width: '84%',
    minHeight: 88,
    marginTop: 20,
    padding: 12,
    borderRadius: 8,
    color: 'white',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  button: {
    marginTop: 20,
    padding: 12,
    backgroundColor: '#3b82f6',
    borderRadius: 8,
  },
  cancelButton: {
    position: 'absolute',
    bottom: 40,
    padding: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 8,
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
  },
});
