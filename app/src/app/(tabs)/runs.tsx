import { useState } from 'react';
import { Linking, View } from 'react-native';
import { api } from '../../api';
import { Pending } from '../../Pending';
import { money, useSession } from '../../session';
import { useTheme } from '../../theme';
import { Badge, Button, Input, Loading, RequireUser, Screen, Text, useAction, useLoad } from '../../ui';
import type { Delivery } from '../../types';

function Runs() {
  const { config } = useSession();
  const { s, colors } = useTheme();
  const { data, error, reload } = useLoad(() => api<Delivery[]>('/courier/deliveries'));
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
  const done = data.filter((d) => d.status === 'delivered');

  return (
    <Screen>
      <View style={{ backgroundColor: colors.hero, borderRadius: 24, padding: 20, gap: 4 }}>
        <Text style={{ color: colors.heroInk, fontSize: 12 }}>Vos gains</Text>
        <Text style={[s.h1, { color: colors.heroInk, fontSize: 32, lineHeight: 42 }]}>{money(done.reduce((t, d) => t + d.fee, 0), config.currency)}</Text>
        <Text style={{ color: colors.heroInk, fontSize: 12 }}>{done.length} course(s) terminée(s)</Text>
      </View>
      {!data.length && <Text style={s.muted}>Acceptez une course pour la voir ici.</Text>}
      {data.map((d) => (
        <View key={d.id} style={s.card}>
          <Text style={s.h2}>Commande n° {d.order_id}</Text>
          <Badge status={d.status} />
          <Text>Collecte : {d.seller_name}, {d.pickup_address ?? '—'}</Text>
          {d.items.map((i, n) => <Text key={n} style={s.muted}>{i.quantity} × {i.title} ({i.size}, {i.color})</Text>)}
          {d.status !== 'delivered' && (
            <>
              <Text>Client : {d.buyer_name}, {d.dropoff_address}</Text>
              <View style={s.row}>
                <Button title="Appeler le vendeur" icon="call-outline" variant="outline" onPress={() => Linking.openURL(`tel:${d.seller_phone}`)} />
                <Button title="Appeler le client" icon="call-outline" variant="outline" onPress={() => Linking.openURL(`tel:${d.buyer_phone}`)} />
                <Button title="Carte" icon="map-outline" variant="outline" onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.dropoff_address ?? '')}`)} />
              </View>
            </>
          )}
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
function Gate() {
  const { user } = useSession();
  return user?.approved ? <Runs /> : <Pending />;
}
export default () => <RequireUser><Gate /></RequireUser>;
