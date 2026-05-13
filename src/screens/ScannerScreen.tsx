import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, Alert, TouchableOpacity, TextInput } from 'react-native';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import { PairingQrPayloadSchema } from '../protocol';

export const ScannerScreen = ({ onPairSuccess, onCancel }: { 
  onPairSuccess: (data: any) => void;
  onCancel: () => void;
}) => {
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');
  const [isScanning, setIsScanning] = useState(true);
  const [manualPayload, setManualPayload] = useState('');

  useEffect(() => {
    if (!hasPermission) {
      requestPermission();
    }
  }, [hasPermission]);

  function parsePairingPayload(value: string) {
    try {
      const parsed = PairingQrPayloadSchema.parse(JSON.parse(value || '{}'));

      if (new Date(parsed.expires_at).getTime() <= Date.now()) {
        Alert.alert('QR Code expirado', 'Gere um novo código no Desktop Agent.');
        setIsScanning(true);
        return;
      }

      setIsScanning(false);
      onPairSuccess(parsed);
    } catch (_err) {
      Alert.alert('QR Code inválido', 'Este QR Code não é um código Sessionux válido.');
      setIsScanning(true);
    }
  }

  if (!hasPermission) {
    return (
      <View style={styles.centered}>
        <Text>Camera permission is required to scan QR codes.</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.centered}>
        <Text>No camera device found.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={isScanning}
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
          onPress={() => parsePairingPayload(manualPayload)}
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
