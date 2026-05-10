import MapView, { Marker, Polyline } from 'react-native-maps';
import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { StyleSheet, View } from 'react-native';

export default function MapTab() {
  const [region, setRegion] = useState({ latitude: 35.681236, longitude: 139.767125, latitudeDelta: 0.05, longitudeDelta: 0.05 });
  const [trail, setTrail] = useState<Array<{ latitude: number; longitude: number }>>([]);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({});
      setRegion((r) => ({ ...r, latitude: loc.coords.latitude, longitude: loc.coords.longitude }));
    })();
  }, []);

  return (
    <View style={styles.container}>
      <MapView style={StyleSheet.absoluteFillObject} initialRegion={region}>
        {trail.length > 1 && (
          <Polyline coordinates={trail} strokeColor="#0a84ff" strokeWidth={4} />
        )}
        <Marker coordinate={{ latitude: region.latitude, longitude: region.longitude }} />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});


