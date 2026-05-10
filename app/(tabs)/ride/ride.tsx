import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View, SafeAreaView, ActivityIndicator } from 'react-native';
import MapView, { Marker, Polyline, Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { Accelerometer } from 'expo-sensors';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { isThumbsUpLoose } from '../../../utils/gestureDetector';
import * as MediaLibrary from 'expo-media-library';

type LatLng = { latitude: number; longitude: number };

function toKmh(metersPerSecond: number | null | undefined): number {
  if (!metersPerSecond && metersPerSecond !== 0) return 0;
  return Math.max(0, metersPerSecond * 3.6);
}

function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6371e3;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const s =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  return R * c;
}

export default function RideTab() {
  const router = useRouter();
  const [camPermission, requestCamPermission] = useCameraPermissions();
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [region, setRegion] = useState<Region | null>(null);
  const [trail, setTrail] = useState<LatLng[]>([]);
  const [distanceKm, setDistanceKm] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [running, setRunning] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const cameraRef = useRef<CameraView | null>(null);
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const recordingPromiseRef = useRef<Promise<{ uri: string }> | null>(null);
  const pendingVideoUriRef = useRef<string | null>(null);
  const isRecordingRef = useRef(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const hasNavigatedToResultRef = useRef(false);
  // ライド時間（停止中を除く）
  const [elapsedMs, setElapsedMs] = useState(0);
  const rideStartedAtRef = useRef<number | null>(null);
  const pauseStartedAtRef = useRef<number | null>(null);
  const totalPausedMsRef = useRef(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const locSubRef = useRef<Location.LocationSubscription | null>(null);
  const rideStartRef = useRef<number | null>(null);
  const accelSubRef = useRef<any | null>(null);
  const accelSpeedMsRef = useRef(0); // 加速度から推定する速度[m/s]
  const lastAccelTsRef = useRef<number | null>(null);
  const lastLocTsRef = useRef<number | null>(null);
  const lastLocRef = useRef<LatLng | null>(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setHasPermission(status === 'granted');
      if (status !== 'granted') return;
      const last = await Location.getLastKnownPositionAsync();
      const initial = last || (await Location.getCurrentPositionAsync({}));
      setRegion({
        latitude: initial.coords.latitude,
        longitude: initial.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    })();
  }, []);

  const formattedTime = useMemo(() => {
    const totalSec = Math.floor(elapsedMs / 1000);
    const h = Math.floor(totalSec / 3600)
      .toString()
      .padStart(2, '0');
    const m = Math.floor((totalSec % 3600) / 60)
      .toString()
      .padStart(2, '0');
    const s = Math.floor(totalSec % 60)
      .toString()
      .padStart(2, '0');
    return `${h}:${m}:${s}`;
  }, [elapsedMs]);

  const startRide = useCallback(async () => {
    if (!hasPermission) {
      Alert.alert('位置情報の権限が必要です');
      return;
    }
    // カメラ権限確認＋起動
    try {
      if (!camPermission?.granted) {
        await requestCamPermission();
      }
      const mediaPerm = await MediaLibrary.requestPermissionsAsync();
      if (mediaPerm.granted) setCameraOn(true);
    } catch {}
    setRunning(true);
    if (rideStartRef.current == null) {
      // 初回開始のみ、走行データをリセット
      rideStartRef.current = Date.now();
      rideStartedAtRef.current = rideStartRef.current;
      setElapsedMs(0);
      setTrail([]);
      setDistanceKm(0);
      totalPausedMsRef.current = 0;
    } else if (pauseStartedAtRef.current) {
      // 再開: 直前の停止分を合算
      totalPausedMsRef.current += Date.now() - pauseStartedAtRef.current;
      pauseStartedAtRef.current = null;
    }
    accelSpeedMsRef.current = 0;
    lastAccelTsRef.current = null;
    lastLocTsRef.current = null;
    lastLocRef.current = null;

    timerRef.current = setInterval(() => {
      if (rideStartRef.current) {
        const now = Date.now();
        const paused = totalPausedMsRef.current + (pauseStartedAtRef.current ? (now - pauseStartedAtRef.current) : 0);
        setElapsedMs(now - (rideStartedAtRef.current ?? now) - paused);
      }
    }, 1000);

    locSubRef.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 1000,
        distanceInterval: 1,
        mayShowUserSettingsDialog: true,
      },
      (pos) => {
        const { latitude, longitude, speed } = pos.coords;
        setRegion((prev) =>
          prev
            ? { ...prev, latitude, longitude }
            : { latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }
        );
        setTrail((prev) => {
          const next = [...prev, { latitude, longitude }];
          const now = Date.now();
          if (prev.length > 0) {
            const last = prev[prev.length - 1];
            const deltaM = haversineMeters(last, { latitude, longitude });
            setDistanceKm((d) => d + deltaM / 1000);
            const dt = lastLocTsRef.current ? (now - lastLocTsRef.current) / 1000 : 1;
            const gpsSpeedMsFromDelta = dt > 0 ? deltaM / dt : 0;
            const gpsSpeedMs = Number.isFinite(speed ?? NaN) && (speed ?? 0) > 0 ? (speed as number) : gpsSpeedMsFromDelta;
            // 加速度ベース速度（簡易推定）
            const accelMs = accelSpeedMsRef.current;
            const combinedMs = 0.7 * gpsSpeedMs + 0.3 * Math.max(0, accelMs);
            setSpeedKmh(combinedMs * 3.6);
          }
          lastLocTsRef.current = now;
          lastLocRef.current = { latitude, longitude };
          return next;
        });
      }
    );

    // 加速度センサー購読（200ms間隔）
    Accelerometer.setUpdateInterval(200);
    accelSubRef.current = Accelerometer.addListener(({ x, y, z }) => {
      const g = Math.sqrt(x * x + y * y + z * z); // おおよその重力含む加速度 [g]
      const a = Math.max(0, (g - 1) * 9.81); // 1g を引き、m/s^2 へ
      const now = Date.now();
      if (lastAccelTsRef.current) {
        const dt = (now - lastAccelTsRef.current) / 1000;
        // 簡易積分＋減衰（ドラッグ項）で暴走抑制
        const v = Math.max(0, accelSpeedMsRef.current + a * dt - accelSpeedMsRef.current * 0.15 * dt);
        accelSpeedMsRef.current = isFinite(v) ? v : 0;
      }
      lastAccelTsRef.current = now;
    });
  }, [hasPermission]);

  const stopRide = useCallback(() => {
    setRunning(false);
    // 停止開始時刻を記録（再開時に合算）
    if (!pauseStartedAtRef.current) pauseStartedAtRef.current = Date.now();
    // 停止中もカメラは維持する
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (locSubRef.current) {
      locSubRef.current.remove();
      locSubRef.current = null;
    }
    if (accelSubRef.current) {
      accelSubRef.current.remove();
      accelSubRef.current = null;
    }
  }, []);

  const finishRide = useCallback(async () => {
    if (hasNavigatedToResultRef.current) return;
    setIsFinishing(true);
    if (running) stopRide();
    const durationMs = elapsedMs;
    const totalKm = distanceKm;
    const avgSpeedKmh = durationMs > 0 ? (totalKm / (durationMs / 3600000)) : 0;
    const startedAt = rideStartRef.current ?? Date.now();
    const endedAt = Date.now();
    // 記録はリザルト画面で保存可否を選択
    // 録画を停止し保存（録画不要でも安全に停止）
    try {
      if (cameraRef.current) {
        try {
          // @ts-ignore
          if (cameraRef.current.stopRecording) cameraRef.current.stopRecording();
        } catch {}
        // 1) recordAsync 経路
        let result = null as null | { uri: string };
        try {
          result = await recordingPromiseRef.current;
        } catch {}
        // 2) startRecording 経路（コールバックでURIが入るまで待機）
        if (!result || !result.uri) {
          for (let i = 0; i < 40 && !pendingVideoUriRef.current; i += 1) {
            // 6秒程度待機
            // @ts-ignore
            await new Promise((r) => setTimeout(r, 150));
          }
          if (pendingVideoUriRef.current) {
            result = { uri: pendingVideoUriRef.current };
          }
        }
        if (result && result.uri) {
          setRecordingUri(result.uri);
          await MediaLibrary.saveToLibraryAsync(result.uri);
        }
      }
    } catch {}
    setRecordingUri(null);
    recordingPromiseRef.current = null;
    isRecordingRef.current = false;
    pendingVideoUriRef.current = null;
    // カメラ小窓を閉じ、カメラも停止
    setCameraOn(false);
    cameraRef.current = null;
    hasNavigatedToResultRef.current = true;
    router.push({
      pathname: '/ride-result',
      params: {
        durationMs: String(durationMs),
        distanceKm: String(totalKm),
        avgSpeedKmh: String(avgSpeedKmh),
        trail: JSON.stringify(trail),
        startedAt: String(startedAt),
        endedAt: String(endedAt),
      },
    });
    // 測定値はリザルトからホームへ戻る際にリセットされる（タブunmountで初期化）
    setTimeout(() => setIsFinishing(false), 300);
  }, [running, stopRide, elapsedMs, distanceKm, trail, router]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (locSubRef.current) locSubRef.current.remove();
    };
  }, []);

  return (
    <View style={styles.container}>
      {region && (
        <MapView style={StyleSheet.absoluteFill} initialRegion={region} region={region}>
          {trail.length > 1 && (
            <Polyline coordinates={trail} strokeColor="#0a84ff" strokeWidth={4} />
          )}
          <Marker coordinate={{ latitude: region.latitude, longitude: region.longitude }} />
        </MapView>
      )}

      {cameraOn && camPermission?.granted && (
        <View style={styles.cameraPip} pointerEvents="none">
          <CameraView
            ref={(r) => (cameraRef.current = r)}
            style={StyleSheet.absoluteFill}
            facing="back"
            onCameraReady={async () => {
              try {
                // すでに録画中なら何もしない
                if (!isRecordingRef.current && cameraRef.current && running) {
                  isRecordingRef.current = true;
                  // SDK差異に対応: recordAsync / startRecording のどちらか
                  // @ts-ignore
                  const recordAsync = cameraRef.current.recordAsync?.bind(cameraRef.current);
                  // @ts-ignore
                  const startRecording = cameraRef.current.startRecording?.bind(cameraRef.current);

                  if (typeof recordAsync === 'function') {
                    const p = recordAsync({ maxDuration: 60 * 60 });
                    if (p && typeof p.then === 'function') {
                      recordingPromiseRef.current = p as Promise<{ uri: string }>;
                    }
                  } else if (typeof startRecording === 'function') {
                    startRecording({
                      maxDuration: 60 * 60,
                      // @ts-ignore
                      onRecordingFinished: (res: any) => {
                        pendingVideoUriRef.current = res?.uri ?? null;
                      },
                      // @ts-ignore
                      onRecordingError: () => {
                        isRecordingRef.current = false;
                      },
                    });
                  }
                }
              } catch {}
            }}
            onFrame={(() => {
              let lastRun = 0;
              return async (frame: any) => {
                const now = Date.now();
                if (now - lastRun < 500) return;
                lastRun = now;
                // 緩めのサムズアップ判定（Dev Client 推奨）
                try {
                  const toTensor = (frame as any)?.toTensor?.bind(frame);
                  if (!toTensor) return;
                  // @ts-ignore
                  const detector = (global as any).__handDetector__ || detectorRef.current;
                  if (!detector) return;
                  const tensor = await toTensor();
                  const hands = await detector.estimateHands(tensor as any);
                  if (hands?.length) {
                    const kp = (hands[0] as any).keypoints ?? [];
                    if (isThumbsUpLoose(kp)) {
                      setShowTere(true);
                      setTimeout(() => setShowTere(false), 1200);
                    }
                  }
                  tensor?.dispose?.();
                } catch {}
              };
            })()}
          />
        </View>
      )}

      {isFinishing && (
        <View style={styles.loadingOverlayFull} pointerEvents="auto">
          <View style={{ transform: [{ scale: 1.6 }] }}>
            <ActivityIndicator size="large" color="#000" />
          </View>
        </View>
      )}

      <View style={styles.hud}>
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>時間</Text>
            <Text style={styles.statValue}>{formattedTime}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>速度</Text>
            <Text style={styles.statValue}>{speedKmh.toFixed(1)} km/h</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>距離</Text>
            <Text style={styles.statValue}>{distanceKm.toFixed(2)} km</Text>
          </View>
        </View>

        {rideStartRef.current === null && !running ? (
          <Pressable
            accessibilityRole="button"
            onPress={startRide}
            style={[styles.cta, { backgroundColor: '#0a84ff' }]}
          >
            <Text style={styles.ctaText}>ライド開始</Text>
          </Pressable>
        ) : (
          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              onPress={running ? stopRide : startRide}
              style={[styles.cta, styles.ctaHalf, { backgroundColor: running ? '#ff3b30' : '#0a84ff' }]}
            >
              <Text style={styles.ctaText}>{running ? 'ライド停止' : 'ライド再開'}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={finishRide}
              style={[styles.cta, styles.ctaHalf, { backgroundColor: '#333' }]}
            >
              <Text style={styles.ctaText}>ライド終了</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  hud: { position: 'absolute', left: 0, right: 0, bottom: 24, paddingHorizontal: 16 },
  loadingOverlayFull: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center', zIndex: 20 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  stat: { backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12, minWidth: 100, alignItems: 'center' },
  statLabel: { fontSize: 12, color: '#666' },
  statValue: { fontSize: 18, fontWeight: '700' },
  cta: { alignItems: 'center', justifyContent: 'center', height: 48, borderRadius: 12 },
  ctaText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  row: { flexDirection: 'row', gap: 12 },
  ctaHalf: { flex: 1 },
  cameraPip: {
    position: 'absolute',
    top: 20,
    right: 16,
    width: 140,
    height: 180,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)'
  },
});


