import { Text } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';
import { colors } from '../../ui';

const TABS = [
  ['index', 'Accueil', '🏠'],
  ['favorites', 'Favoris', '🤍'],
  ['cart', 'Panier', '🛒'],
  ['orders', 'Commandes', '📦'],
  ['profile', 'Profil', '👤'],
] as const;

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.accent }}>
      {TABS.map(([name, title, icon]) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: () => <Text style={{ fontSize: 18 }}>{icon}</Text> }} />
      ))}
    </Tabs>
  );
}
