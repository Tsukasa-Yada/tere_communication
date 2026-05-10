import { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [isReady, setIsReady] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  return (
    <View style={styles.container}>
      {!permission?.granted ? (
        <Text style={{ color: '#fff' }}>カメラ権限を許可してください。</Text>
      ) : (
        <>
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="back"
            onCameraReady={() => setIsReady(true)}
          />
          <View style={styles.controls}>
            <TouchableOpacity
              style={styles.shutter}
              disabled={!isReady}
              onPress={async () => {
                try {
                  Alert.alert('準備OK', 'カメラは準備できています');
                } catch (e) {
                  Alert.alert('撮影エラー', String(e));
                }
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '600' }}>CAPTURE</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  controls: { position: 'absolute', bottom: 48, width: '100%', alignItems: 'center' },
  shutter: { width: 140, height: 52, borderRadius: 28, backgroundColor: '#0a84ff', alignItems: 'center', justifyContent: 'center' },
});


