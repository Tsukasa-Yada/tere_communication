import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import MapView, { Polyline } from 'react-native-maps';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type LatLng = { latitude: number; longitude: number };

export default function RideResultScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const durationMs = Number(params.durationMs ?? 0);
  const distanceKm = Number(params.distanceKm ?? 0);
  const avgSpeedKmh = Number(params.avgSpeedKmh ?? 0);
  const trail: LatLng[] = params.trail ? JSON.parse(String(params.trail)) : [];
  const startedAt = Number(params.startedAt ?? Date.now());
  const endedAt = Number(params.endedAt ?? Date.now());

  const formatted = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600).toString().padStart(2, '0');
    const m = Math.floor((totalSec % 3600) / 60).toString().padStart(2, '0');
    const s = Math.floor(totalSec % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const saveRide = async () => {
    const record = {
      id: `${startedAt}-${endedAt}`,
      startedAt,
      endedAt,
      durationMs,
      distanceKm: Number(distanceKm.toFixed(3)),
      avgSpeedKmh: Number(avgSpeedKmh.toFixed(2)),
      trail,
    };
    try {
      const raw = await AsyncStorage.getItem('rides');
      const list = raw ? JSON.parse(raw) : [];
      list.push(record);
      await AsyncStorage.setItem('rides', JSON.stringify(list));
    } catch {}
    router.replace('/(tabs)/home');
  };

  const discardRide = async () => {
    router.replace('/(tabs)/home');
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerTitle: 'Ride Result' }} />
      <View style={styles.mapBox}>
        <MapView style={StyleSheet.absoluteFillObject} initialRegion={trail[0] ? {
          latitude: trail[0].latitude,
          longitude: trail[0].longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        } : { latitude: 35.681236, longitude: 139.767125, latitudeDelta: 0.05, longitudeDelta: 0.05 }}>
          {trail.length > 1 && (
            <Polyline coordinates={trail} strokeColor="#0a84ff" strokeWidth={4} />
          )}
        </MapView>
      </View>

      <View style={styles.stats}>
        <Stat label="時間" value={formatted(durationMs)} />
        <Stat label="距離" value={`${distanceKm.toFixed(2)} km`} />
        <Stat label="平均速度" value={`${avgSpeedKmh.toFixed(1)} km/h`} />
      </View>

      <View style={styles.row}>
        <Pressable style={[styles.cta, { backgroundColor: '#0a84ff' }]} onPress={saveRide}>
          <Text style={styles.ctaText}>ライドを保存する</Text>
        </Pressable>
        <Pressable style={[styles.cta, { backgroundColor: '#ff3b30' }]} onPress={discardRide}>
          <Text style={styles.ctaText}>ライドを破棄する</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  mapBox: { height: 260, backgroundColor: '#eee' },
  stats: { padding: 16, gap: 8 },
  stat: { backgroundColor: '#fff', borderRadius: 12, padding: 12 },
  statLabel: { color: '#666', fontSize: 12 },
  statValue: { fontSize: 18, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 12, padding: 16 },
  cta: { flex: 1, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  ctaText: { color: '#fff', fontWeight: '700' },
});


