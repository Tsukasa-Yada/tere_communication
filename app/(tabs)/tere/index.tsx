import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

export default function TereIndex() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tere!</Text>
      <Text style={styles.body}>ここに「いいね!」や検知関連のUIを配置予定です。</Text>
      <Link href="/(tabs)/tere/qr" style={styles.link}>QR を開く</Link>
      <Link href="/(tabs)/tere/friends" style={styles.link}>Tere Friends</Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  title: { fontSize: 22, fontWeight: '700' },
  body: { marginTop: 8, color: '#666' },
  link: { marginTop: 16, color: '#0a84ff', fontSize: 16 },
});


