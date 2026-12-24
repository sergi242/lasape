import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SessionProvider } from '../session';
import { colors } from '../ui';

const SCREENS: [string, string | null][] = [
  ['(tabs)', null], ['onboarding', null], ['welcome', null], ['product/[id]', null],
  ['login', 'Connexion'], ['products', 'Articles'], ['cart', 'Mon panier'], ['checkout', 'Paiement'], ['order/[id]', 'Suivi de commande'],
  ['orders', 'Mes commandes'], ['favorites', 'Favoris'], ['settings', 'Paramètres'], ['help', 'Aide'], ['about', 'À propos'],
  ['seller/index', 'Ma boutique'], ['seller/edit', 'Article'], ['courier', 'Livraisons'], ['admin', 'Validation des livreurs'],
];

export default function Layout() {
  return (
    <SessionProvider>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerTitleAlign: 'center', headerBackTitle: 'Retour', headerTintColor: colors.primary, headerShadowVisible: false, headerTitleStyle: { fontWeight: '800' } }}>
        {SCREENS.map(([name, title]) => (
          <Stack.Screen key={name} name={name} options={title ? { title } : { headerShown: false }} />
        ))}
      </Stack>
    </SessionProvider>
  );
}
