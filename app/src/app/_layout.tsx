import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SessionProvider } from '../session';

export default function Layout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerBackTitle: 'Retour', headerTitleStyle: { fontWeight: '800' } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="product/[id]" options={{ title: 'Article' }} />
        <Stack.Screen name="order/[id]" options={{ title: 'Commande' }} />
        <Stack.Screen name="seller/index" options={{ title: 'Ma boutique' }} />
        <Stack.Screen name="seller/edit" options={{ title: 'Article' }} />
        <Stack.Screen name="courier" options={{ title: 'Livraisons' }} />
        <Stack.Screen name="admin" options={{ title: 'Validation des livreurs' }} />
      </Stack>
    </SessionProvider>
  );
}
