import { Stack } from 'expo-router';

export default function RideStackLayout() {
  return (
    <Stack screenOptions={{ headerBackTitle: '戻る' }}>
      <Stack.Screen name="index" options={{ title: 'Ride' }} />
    </Stack>
  );
}


