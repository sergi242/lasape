import { Tabs } from 'expo-router/js-tabs';
import { useSession } from '../../session';
import { colors, Icon, IconName } from '../../ui';

const TABS: [string, string, IconName, IconName][] = [
  ['index', 'Accueil', 'home-outline', 'home'],
  ['favorites', 'Favoris', 'heart-outline', 'heart'],
  ['cart', 'Panier', 'bag-outline', 'bag'],
  ['orders', 'Commandes', 'cube-outline', 'cube'],
  ['profile', 'Profil', 'person-outline', 'person'],
];

export default function TabsLayout() {
  const { cartCount } = useSession();
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.accent, tabBarInactiveTintColor: colors.muted, headerTitleStyle: { fontWeight: '800' } }}>
      {TABS.map(([name, title, icon, active]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            headerShown: name !== 'index',
            tabBarBadge: name === 'cart' && cartCount ? cartCount : undefined,
            tabBarBadgeStyle: { backgroundColor: colors.accent, color: '#fff' },
            tabBarIcon: ({ focused, color }) => <Icon name={focused ? active : icon} size={22} color={color as string} />,
          }}
        />
      ))}
    </Tabs>
  );
}
