import { Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationTheme } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { roleOf } from '../roles';
import { SessionProvider, useSession } from '../session';
import { ThemeProvider, useTheme } from '../theme';
import { Loading } from '../ui';

type Screen = [string, string | null];
const COMMON: Screen[] = [
  ['(tabs)', null], ['onboarding', null], ['welcome', null],
  ['login', 'Connexion'], ['notifications', 'Notifications'], ['settings', 'Paramètres'], ['help', 'Aide'], ['about', 'À propos'],
];
const BUYER: Screen[] = [
  ['product/[id]', null], ['order/[id]', null], ['products', 'Articles'], ['checkout', 'Paiement'], ['deals', 'Promos'], ['orders', 'Mes commandes'],
];
const SELLER: Screen[] = [['seller/edit', 'Article']];

function Navigation() {
  const { dark, colors, head } = useTheme();
  const base = dark ? DarkTheme : DefaultTheme;
  const { user, ready } = useSession();
  const role = roleOf(user);
  const screen = ([name, title]: Screen) => <Stack.Screen key={name} name={name} options={title ? { title } : { headerShown: false }} />;
  // Les pages autorisées dépendent du rôle : attendre qu'il soit connu.
  if (!ready) return <Loading />;
  return (
    <NavigationTheme value={{ ...base, colors: { ...base.colors, background: colors.bg, card: colors.bg, text: colors.primary, primary: colors.accent, border: colors.border } }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerTitleAlign: 'center', headerBackTitle: 'Retour', headerTintColor: colors.primary, headerShadowVisible: false, headerStyle: { backgroundColor: colors.bg }, headerTitleStyle: { fontFamily: head } }}>
        {COMMON.map(screen)}
        <Stack.Protected guard={role === 'buyer'}>{BUYER.map(screen)}</Stack.Protected>
        <Stack.Protected guard={role === 'seller'}>{SELLER.map(screen)}</Stack.Protected>
      </Stack>
    </NavigationTheme>
  );
}

export default function Layout() {
  return (
    <ThemeProvider>
      <SessionProvider>
        <Navigation />
      </SessionProvider>
    </ThemeProvider>
  );
}
