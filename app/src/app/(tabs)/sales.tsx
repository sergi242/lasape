import { View } from 'react-native';
import { api } from '../../api';
import { useTheme } from '../../theme';
import { Badge, Button, Empty, Loading, RequireUser, Screen, Text, useAction, useLoad } from '../../ui';
import type { Delivery } from '../../types';

function Sales() {
  const { s } = useTheme();
  const { data, error, reload } = useLoad(() => api<Delivery[]>('/seller/deliveries'));
  const { busy, run } = useAction();
  if (!data) return <Loading error={error} />;
  if (!data.length) return <Empty icon="receipt-outline" title="Aucune commande pour le moment." action="Actualiser" onPress={reload} />;
  return (
    <Screen>
      {data.map((d) => (
        <View key={d.id} style={s.card}>
          <Text style={s.h2}>Commande n° {d.order_id}</Text>
          <Badge status={d.status} />
          {d.items.map((i, n) => <Text key={n} style={s.muted}>{i.quantity} × {i.title} ({i.size}, {i.color})</Text>)}
          {d.courier_name && <Text>Livreur : {d.courier_name} · {d.courier_phone}</Text>}
          {d.status === 'preparing' && (
            <Button title="Colis prêt" disabled={busy} onPress={() => run(async () => {
              await api(`/seller/deliveries/${d.id}/ready`, 'POST');
              await reload();
            })} />
          )}
        </View>
      ))}
      <Button title="Actualiser" variant="outline" onPress={reload} />
    </Screen>
  );
}
export default () => <RequireUser><Sales /></RequireUser>;
