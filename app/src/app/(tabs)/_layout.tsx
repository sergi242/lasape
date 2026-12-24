import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { hasSeenIntro } from '../../seen';
import { useSession } from '../../session';
import { colors, Icon, IconName, Loading } from '../../ui';

const TABS: [string, string, IconName, IconName][] = [
  ['index', 'Accueil', 'home-outline', 'home'],
  ['categories', 'Catégories', 'grid-outline', 'grid'],
  ['deals', 'Promos', 'pricetag-outline', 'pricetag'],
  ['notifications', 'Notifications', 'notifications-outline', 'notifications'],
  ['account', 'Compte', 'person-outline', 'person'],
];

export default function TabsLayout() {
  const { unread, user, ready } = useSession();
  const [seen, setSeen] = useState<boolean>();
  useEffect(() => void hasSeenIntro().then(setSeen), []);
  if (!ready || seen === undefined) return <Loading />;
  if (!seen && !user) return <Redirect href="/onboarding" />;
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.accent, tabBarInactiveTintColor: colors.muted, headerTitleAlign: 'center', headerTitleStyle: { fontWeight: '800' } }}>
      {TABS.map(([name, title, icon, active]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            headerShown: name === 'categories' || name === 'deals' || name === 'notifications',
            tabBarBadge: name === 'notifications' && unread ? unread : undefined,
            tabBarBadgeStyle: { backgroundColor: colors.danger, color: '#fff' },
            tabBarIcon: ({ focused, color }) => <Icon name={focused ? active : icon} size={22} color={color as string} />,
          }}
        />
      ))}
    </Tabs>
  );
}
