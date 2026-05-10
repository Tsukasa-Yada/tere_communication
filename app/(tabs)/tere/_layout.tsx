import { Stack } from 'expo-router';

export default function TereStackLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Tere!' }} />
      <Stack.Screen name="friends" options={{ title: 'Tere Friends' }} />
      <Stack.Screen name="qr" options={{ title: 'QR' }} />
    </Stack>
  );
}


