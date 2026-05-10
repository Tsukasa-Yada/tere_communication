import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Friend = { id: string; displayName: string };

export default function FriendsScreen() {
  const [friends, setFriends] = useState<Friend[]>([]);

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem('friends');
      if (raw) setFriends(JSON.parse(raw));
    })();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tere Friends</Text>
      <FlatList
        data={friends}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => <Text style={styles.item}>@{item.id} {item.displayName}</Text>}
        ListEmptyComponent={<Text style={{ color: '#666' }}>まだ友だちがいません</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  item: { paddingVertical: 8, fontSize: 16 },
});


