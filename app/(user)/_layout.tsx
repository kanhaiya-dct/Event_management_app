import { Stack, Redirect } from 'expo-router';
import { useAuth } from '../../features/auth/AuthContext';
import { View, ActivityIndicator } from 'react-native';

export default function UserLayout() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f9fafb' }}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  // Redirect to login if not authenticated
  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  // Redirect to admin if role is admin
  if (user.role === 'admin') {
    return <Redirect href="/(admin)/dashboard" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="my-registrations" />
      <Stack.Screen name="event/[id]" />
      <Stack.Screen name="pass/[id]" />
    </Stack>
  );
}
