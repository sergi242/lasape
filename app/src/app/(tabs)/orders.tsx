import { Pressable, Text } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../api';
import { money, useSession } from '../../session';
import { Loading, RequireUser, s, Screen, STATUS, useLoad } from '../../ui';
import type { Order } from '../../types';

function Orders() {
  const { config } = useSession();
  const { data, error } = useLoad(() => api<Order[]>('/orders'));
  if (!data) return <Loading error={error} />;
  return (
    <Screen>
      {!data.length && <Text style={s.muted}>Aucune commande.</Text>}
      {data.map((o) => (
        <Pressable key={o.id} style={s.card} onPress={() => router.push(`/order/${o.id}`)}>
          <Text style={s.h2}>Commande n° {o.id}</Text>
          <Text>{STATUS[o.status]}</Text>
          <Text style={s.price}>{money(o.items_total + o.delivery_total, config.currency)}</Text>
        </Pressable>
      ))}
    </Screen>
  );
}
export default () => <RequireUser><Orders /></RequireUser>;
