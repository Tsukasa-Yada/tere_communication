import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { View as RNView } from 'react-native';

export default function HomeTab() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tere Communication</Text>
      <Text style={styles.subtitle}>サイクリストの挨拶で「いいね!」を送り合う</Text>
      {/* メインエリア（プレースホルダ） */}
      <RNView style={styles.card}>
        <Text style={styles.cardTitle}>最近の統計（プレースホルダ）</Text>
        <Text style={styles.cardBody}>走行距離、獲得標高、いいね!回数などをここに表示</Text>
      </RNView>
      <RNView style={styles.card}>
        <Text style={styles.cardTitle}>最近のルート（プレースホルダ）</Text>
        <Text style={styles.cardBody}>ミニマップやポリラインのプレビュー</Text>
      </RNView>
      <Link href="/camera" style={styles.link}>カメラを開く</Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  title: { fontSize: 24, fontWeight: '700' },
  subtitle: { marginTop: 8, color: '#666' },
  link: { marginTop: 24, color: '#0a84ff', fontSize: 18 },
  card: { width: '100%', backgroundColor: '#fff', borderRadius: 12, padding: 16, marginTop: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  cardTitle: { fontWeight: '700', marginBottom: 6 },
  cardBody: { color: '#666' },
});


