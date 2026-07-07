import { Redirect } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import { View, ActivityIndicator } from 'react-native';

export default function Index() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0D0F17' }}>
        <ActivityIndicator color="#FF5533" size="large" />
      </View>
    );
  }

  return <Redirect href={user ? '/(app)/interventions' : '/login'} />;
}
