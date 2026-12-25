import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../api';
import { useSession } from '../session';
import { useTheme } from '../theme';
import { Empty, Icon, Loading, RequireUser, Screen, useLoad, Text } from '../ui';
import type { Notification } from '../types';

function List() {
  const { colors, s } = useTheme();
  const { user, setUnread } = useSession();
  const { data, error } = useLoad(async () => {
    const list = await api<Notification[]>('/notifications');
    await api('/notifications/read', 'POST');
    setUnread(0);
    return list;
  });
  if (!data) return <Loading error={error} />;
  if (!data.length) return <Empty icon="notifications-outline" title="Aucune notification." />;
  const open = (n: Notification) => {
    if (n.order_id && user?.role === 'buyer') router.push(`/order/${n.order_id}`);
    else if (user?.role === 'seller') router.push('/sales');
    else if (user?.role === 'courier') router.push('/');
  };
  return (
    <Screen>
      {data.map((n) => (
        <Pressable key={n.id} style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }, !n.read && { backgroundColor: colors.accentSoft }]} onPress={() => open(n)}>
          <Icon name="notifications" color={colors.accent} />
          <View style={{ flex: 1 }}>
            <Text>{n.message}</Text>
            <Text style={[s.muted, { fontSize: 12 }]}>{new Date(n.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</Text>
          </View>
        </Pressable>
      ))}
    </Screen>
  );
}
export default () => <RequireUser><List /></RequireUser>;
