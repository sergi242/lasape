import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { roleOf } from '../../roles';
import { hasSeenIntro } from '../../seen';
import { useSession } from '../../session';
import { fonts, useTheme } from '../../theme';
import { Icon, IconName, Loading } from '../../ui';
import type { Role } from '../../types';

type Tab = { name: string; title: string; header?: string; icon: IconName; active: IconName };
const tab = (name: string, title: string, icon: string, header?: string): Tab =>
  ({ name, title, header, icon: `${icon}-outline` as IconName, active: icon as IconName });

// L'accueil « / » existe pour tous ; son titre dépend du rôle.
const HOME: Record<Role, Tab> = {
  buyer: tab('index', 'Accueil', 'home'),
  seller: tab('index', 'Tableau', 'stats-chart', 'Ma boutique'),
  courier: tab('index', 'Courses', 'navigate', 'Courses disponibles'),
  admin: tab('index', 'Livreurs', 'shield-checkmark', 'Validation des livreurs'),
};
// Chaque rôle n'a que ses propres onglets.
const TABS: Record<Role, Tab[]> = {
  buyer: [
    tab('categories', 'Catégories', 'grid', 'Catégories'),
    tab('favorites', 'Favoris', 'heart', 'Favoris'),
    tab('cart', 'Panier', 'bag', 'Mon panier'),
  ],
  seller: [
    tab('sales', 'Commandes', 'receipt', 'Commandes à préparer'),
    tab('catalog', 'Articles', 'shirt', 'Mes articles'),
  ],
  courier: [tab('runs', 'Mes courses', 'bicycle', 'Mes courses')],
  admin: [],
};
const ACCOUNT = tab('account', 'Compte', 'person');

export default function TabsLayout() {
  const { cartCount, user, ready } = useSession();
  const { colors, head } = useTheme();
  const insets = useSafeAreaInsets();
  const [seen, setSeen] = useState<boolean>();
  useEffect(() => void hasSeenIntro().then(setSeen), []);
  if (!ready || seen === undefined) return <Loading />;
  if (!seen && !user) return <Redirect href="/onboarding" />;
  const role = roleOf(user);

  const screen = ({ name, title, header, icon, active }: Tab) => (
    <Tabs.Screen
      key={name}
      name={name}
      options={{
        title,
        headerTitle: header,
        headerShown: !!header,
        tabBarBadge: name === 'cart' && cartCount ? cartCount : undefined,
        tabBarBadgeStyle: { backgroundColor: colors.accent, color: colors.onAccent },
        tabBarIcon: ({ focused, color }) => <Icon name={focused ? active : icon} size={22} color={color as string} />,
      }}
    />
  );

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, height: 64 + insets.bottom, paddingTop: 6, paddingBottom: 6 + insets.bottom },
        tabBarLabelStyle: { fontFamily: fonts.semi, fontSize: 10, lineHeight: 15 },
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        headerTintColor: colors.primary,
        headerTitleStyle: { fontFamily: head, fontSize: 22 },
      }}
    >
      {screen(HOME[role])}
      {(Object.keys(TABS) as Role[]).map((r) => (
        <Tabs.Protected key={r} guard={role === r}>
          {TABS[r].map(screen)}
        </Tabs.Protected>
      ))}
      {screen(ACCOUNT)}
    </Tabs>
  );
}
