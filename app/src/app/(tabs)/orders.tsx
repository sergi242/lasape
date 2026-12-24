import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../api';
import { money, useSession } from '../../session';
import { Badge, Empty, Loading, RequireUser, s, Screen, useLoad } from '../../ui';
import type { Order } from '../../types';

function Orders() {
  const { config } = useSession();
  const { data, error } = useLoad(() => api<Order[]>('/orders'));
  if (!data) return <Loading error={error} />;
  if (!data.length) return <Empty icon="cube-outline" title="Aucune commande pour le moment." action="Découvrir les articles" onPress={() => router.push('/')} />;
  return (
    <Screen>
      {data.map((o) => (
        <Pressable key={o.id} style={s.card} onPress={() => router.push(`/order/${o.id}`)}>
          <View style={s.between}>
            <Text style={s.h2}>Commande n° {o.id}</Text>
            <Text style={s.price}>{money(o.items_total + o.delivery_total, config.currency)}</Text>
          </View>
          <Text style={s.muted}>{new Date(o.created_at).toLocaleDateString('fr-FR')} · {o.address}</Text>
          <Badge status={o.status} />
        </Pressable>
      ))}
    </Screen>
  );
}
export default () => <RequireUser><Orders /></RequireUser>;
