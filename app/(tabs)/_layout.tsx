import { Tabs } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { TouchableOpacity } from 'react-native';
import { View } from 'react-native';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size, focused }) => {
          switch (route.name) {
            case 'home':
              return <Ionicons name={focused ? 'home' : 'home-outline'} size={size} color={color} />;
            case 'map':
              return <Ionicons name={focused ? 'map' : 'map-outline'} size={size} color={color} />;
            case 'ride':
              return <MaterialCommunityIcons name="bike" size={size} color={color} />;
            case 'tere':
              return <Ionicons name={focused ? 'heart' : 'heart-outline'} size={size} color={color} />;
            case 'you':
              return <Ionicons name={focused ? 'person' : 'person-outline'} size={size} color={color} />;
            default:
              return <View />;
          }
        },
      })}
    >
      <Tabs.Screen
        name="home"
        options={{
          tabBarLabel: 'ホーム',
          headerTitle: 'Tere Communication',
          headerTitleAlign: 'center',
          headerLeft: () => (
            <TouchableOpacity accessibilityLabel="search" style={{ paddingHorizontal: 12 }}>
              <Ionicons name="search" size={22} />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <TouchableOpacity accessibilityLabel="user" style={{ paddingHorizontal: 12 }}>
              <Ionicons name="person-circle" size={26} />
            </TouchableOpacity>
          ),
        }}
      />
      <Tabs.Screen name="map" options={{ tabBarLabel: 'マップ', headerTitle: 'Map' }} />
      <Tabs.Screen name="ride" options={{ tabBarLabel: 'ライド', headerShown: false, unmountOnBlur: true }} />
      <Tabs.Screen name="tere" options={{ tabBarLabel: 'Tere!', headerShown: false }} />
      <Tabs.Screen name="you" options={{ tabBarLabel: 'You', headerTitle: 'You' }} />
    </Tabs>
  );
}


