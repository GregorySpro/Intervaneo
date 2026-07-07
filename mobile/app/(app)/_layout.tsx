import { Stack } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import { Redirect } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';

export default function AppLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0D0F17', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color="#FF5533" size="large" />
      </View>
    );
  }

  if (!user) return <Redirect href="/login" />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#0D0F17' },
        animation: 'slide_from_right',
      }}
    />
  );
}
