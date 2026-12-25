import { View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../api';
import { Pending } from '../Pending';
import { money, useSession } from '../session';
import { useTheme } from '../theme';
import { Button, Empty, Loading, RequireUser, Screen, Text, useAction, useLoad } from '../ui';
import type { Delivery } from '../types';

function Available() {
  const { config } = useSession();
  const { s } = useTheme();
  const { data, error, reload } = useLoad(() => api<Delivery[]>('/courier/available'));
  const { busy, run } = useAction();
  if (!data) return <Loading error={error} />;
  if (!data.length) return <Empty icon="navigate-outline" title="Aucune course pour le moment." action="Actualiser" onPress={reload} />;
  return (
    <Screen>
      {data.map((d) => (
        <View key={d.id} style={s.card}>
          <View style={s.between}>
            <Text style={s.h2}>{d.seller_name}</Text>
            <Text style={s.price}>{money(d.fee, config.currency)}</Text>
          </View>
          <Text>{d.pickup_address ?? 'Adresse non renseignée'}</Text>
          {d.items.map((i, n) => <Text key={n} style={s.muted}>{i.quantity} × {i.title} ({i.size}, {i.color})</Text>)}
          <Button title="Accepter" disabled={busy} onPress={() => run(async () => {
            try {
              await api(`/courier/deliveries/${d.id}/accept`, 'POST');
              router.push('/runs');
            } finally {
              await reload();
            }
          })} />
        </View>
      ))}
      <Button title="Actualiser" variant="outline" onPress={reload} />
    </Screen>
  );
}
function Gate() {
  const { user } = useSession();
  return user?.approved ? <Available /> : <Pending />;
}
export default () => <RequireUser><Gate /></RequireUser>;
