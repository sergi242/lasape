import { Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationTheme } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { SessionProvider } from '../session';
import { ThemeProvider, useTheme } from '../theme';

const SCREENS: [string, string | null][] = [
  ['(tabs)', null], ['onboarding', null], ['welcome', null], ['product/[id]', null], ['order/[id]', null],
  ['login', 'Connexion'], ['products', 'Articles'], ['checkout', 'Paiement'], ['deals', 'Promos'], ['notifications', 'Notifications'],
  ['orders', 'Mes commandes'], ['settings', 'Paramètres'], ['help', 'Aide'], ['about', 'À propos'],
  ['seller/index', 'Ma boutique'], ['seller/edit', 'Article'], ['courier', 'Livraisons'], ['admin', 'Validation des livreurs'],
];

function Navigation() {
  const { dark, colors, head } = useTheme();
  const base = dark ? DarkTheme : DefaultTheme;
  return (
    <NavigationTheme value={{ ...base, colors: { ...base.colors, background: colors.bg, card: colors.bg, text: colors.primary, primary: colors.accent, border: colors.border } }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerTitleAlign: 'center', headerBackTitle: 'Retour', headerTintColor: colors.primary, headerShadowVisible: false, headerStyle: { backgroundColor: colors.bg }, headerTitleStyle: { fontFamily: head } }}>
        {SCREENS.map(([name, title]) => (
          <Stack.Screen key={name} name={name} options={title ? { title } : { headerShown: false }} />
        ))}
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
