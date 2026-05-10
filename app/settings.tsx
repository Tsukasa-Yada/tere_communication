import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import * as Notifications from 'expo-notifications';

export default function SettingsScreen() {
  const [notifGranted, setNotifGranted] = useState<boolean | null>(null);

  useEffect(() => {
    (async () => {
      const settings = await Notifications.getPermissionsAsync();
      setNotifGranted(settings.granted);
    })();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>設定</Text>
      <View style={styles.row}>
        <Text style={styles.label}>通知を許可</Text>
        <Switch
          value={!!notifGranted}
          onValueChange={async (next) => {
            if (next) {
              const res = await Notifications.requestPermissionsAsync();
              setNotifGranted(res.granted);
              if (!res.granted) {
                Alert.alert('通知の権限', '設定アプリから通知を有効にしてください');
              }
            } else {
              Alert.alert('通知設定', '通知の無効化は端末の設定アプリから行ってください');
            }
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24 },
  title: { fontSize: 22, fontWeight: '600', marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  label: { fontSize: 16 },
});


