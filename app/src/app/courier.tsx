import { useState } from 'react';
import { View } from 'react-native';
import { api } from '../api';
import { money, useSession } from '../session';
import { useTheme } from '../theme';
import { Button, Input, Loading, RequireUser, Screen, STATUS, useAction, useLoad, Text } from '../ui';
import type { Delivery } from '../types';

function Courier() {
  const { s } = useTheme();
  const { config } = useSession();
  const { data, error, reload } = useLoad(async () => ({
    available: await api<Delivery[]>('/courier/available'),
    mine: await api<Delivery[]>('/courier/deliveries'),
  }));
  const [codes, setCodes] = useState<Record<number, string>>({});
  const { busy, run } = useAction();
  if (!data) return <Loading error={error} />;

  const act = (d: Delivery, action: string, body?: object) =>
    run(async () => {
      try {
        await api(`/courier/deliveries/${d.id}/${action}`, 'POST', body);
      } finally {
        await reload();
      }
    });
  const content = (d: Delivery) => d.items.map((i, n) => <Text key={n} style={s.muted}>{i.quantity} × {i.title} ({i.size}, {i.color})</Text>);
  const earned = data.mine.filter((d) => d.status === 'delivered').reduce((t, d) => t + d.fee, 0);

  return (
    <Screen>
      <Text style={s.price}>Gains : {money(earned, config.currency)}</Text>
      <Text style={s.h2}>Courses disponibles</Text>
      {!data.available.length && <Text style={s.muted}>Aucune course pour le moment.</Text>}
      {data.available.map((d) => (
        <View key={d.id} style={s.card}>
          <Text>{d.seller_name} — {d.pickup_address ?? 'adresse non renseignée'}</Text>
          {content(d)}
          <Text style={s.price}>{money(d.fee, config.currency)}</Text>
          <Button title="Accepter" disabled={busy} onPress={() => act(d, 'accept')} />
        </View>
      ))}
      <Button title="Actualiser" variant="outline" onPress={reload} />

      <Text style={s.h2}>Mes courses</Text>
      {data.mine.map((d) => (
        <View key={d.id} style={s.card}>
          <Text>Commande n° {d.order_id} — {STATUS[d.status]}</Text>
          <Text>Collecte : {d.seller_name}, {d.seller_phone}, {d.pickup_address ?? '—'}</Text>
          {d.status !== 'delivered' && <Text>Client : {d.buyer_name}, {d.buyer_phone}, {d.dropoff_address}</Text>}
          {content(d)}
          {d.status === 'assigned' && <Button title="Colis récupéré" disabled={busy} onPress={() => act(d, 'pickup')} />}
          {d.status === 'picked_up' && (
            <>
              <Input placeholder="Code donné par le client" keyboardType="number-pad" value={codes[d.id] ?? ''} onChangeText={(v) => setCodes({ ...codes, [d.id]: v })} />
              <Button title="Confirmer la livraison" disabled={busy || (codes[d.id]?.length ?? 0) !== 6} onPress={() => act(d, 'deliver', { code: codes[d.id] })} />
            </>
          )}
        </View>
      ))}
    </Screen>
  );
}
export default () => <RequireUser><Courier /></RequireUser>;
