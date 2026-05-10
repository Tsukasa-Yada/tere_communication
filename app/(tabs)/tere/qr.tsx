import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { BarCodeScanningResult } from 'expo-camera/build/legacy/Camera.types';
import QRCode from 'react-native-qrcode-svg';
import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function QRScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [me, setMe] = useState<string>('');

  useEffect(() => {
    (async () => {
      let id = await AsyncStorage.getItem('me:id');
      if (!id) {
        id = await Crypto.randomUUID();
        await AsyncStorage.setItem('me:id', id);
      }
      setMe(id);
    })();
  }, []);

  useEffect(() => { if (!permission?.granted) requestPermission(); }, [permission, requestPermission]);

  const onScanned = async (res: BarCodeScanningResult) => {
    try {
      const friendId = res.data.trim();
      const raw = await AsyncStorage.getItem('friends');
      const list = raw ? JSON.parse(raw) : [];
      if (!list.find((f: any) => f.id === friendId)) {
        list.push({ id: friendId, displayName: friendId.slice(0, 6) });
        await AsyncStorage.setItem('friends', JSON.stringify(list));
      }
      Alert.alert('フォローしました', `@${friendId}`);
    } catch (e) {
      Alert.alert('読み取りエラー', String(e));
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>あなたのQR</Text>
      {!!me && <QRCode value={me} size={160} />}
      <Text style={styles.subtitle}>スキャンしてフォロー</Text>
      {permission?.granted && (
        <View style={{ height: 200, width: '100%', marginTop: 12 }}>
          <CameraView style={StyleSheet.absoluteFill} onBarcodeScanned={onScanned} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  subtitle: { marginTop: 12, color: '#666' },
});


