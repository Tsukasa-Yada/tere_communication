import { StyleSheet, Text, View } from 'react-native';

export default function YouTab() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>You</Text>
      <Text style={styles.body}>プロフィールやフォロー/フォロワーは後ほど実装します。</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '700' },
  body: { marginTop: 8, color: '#666' },
});


