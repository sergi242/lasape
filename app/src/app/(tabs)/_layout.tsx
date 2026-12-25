import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hasSeenIntro } from '../../seen';
import { useSession } from '../../session';
import { fonts, useTheme } from '../../theme';
import { Icon, IconName, Loading } from '../../ui';

const TABS: [string, string, IconName, IconName][] = [
  ['index', 'Accueil', 'home-outline', 'home'],
  ['categories', 'Catégories', 'grid-outline', 'grid'],
  ['favorites', 'Favoris', 'heart-outline', 'heart'],
  ['cart', 'Panier', 'bag-outline', 'bag'],
  ['account', 'Compte', 'person-outline', 'person'],
];

export default function TabsLayout() {
  const { colors, head } = useTheme();
  const { cartCount, user, ready } = useSession();
  const insets = useSafeAreaInsets();
  const [seen, setSeen] = useState<boolean>();
  useEffect(() => void hasSeenIntro().then(setSeen), []);
  if (!ready || seen === undefined) return <Loading />;
  if (!seen && !user) return <Redirect href="/onboarding" />;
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
        headerTitleStyle: { fontFamily: head, fontSize: 24 },
      }}
    >
      {TABS.map(([name, title, icon, active]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            headerTitle: name === 'cart' ? 'Mon panier' : title,
            headerShown: name === 'categories' || name === 'favorites' || name === 'cart',
            tabBarBadge: name === 'cart' && cartCount ? cartCount : undefined,
            tabBarBadgeStyle: { backgroundColor: colors.accent, color: colors.onAccent },
            tabBarIcon: ({ focused, color }) => <Icon name={focused ? active : icon} size={22} color={color as string} />,
          }}
        />
      ))}
    </Tabs>
  );
}
