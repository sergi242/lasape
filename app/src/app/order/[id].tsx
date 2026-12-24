import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { api } from '../../api';
import { money, useSession } from '../../session';
import { Badge, Button, colors, Icon, Input, Loading, RequireUser, Row, s, Screen, STATUS, useAction, useLoad } from '../../ui';
import type { OrderDetail } from '../../types';

const STEPS = ['preparing', 'ready', 'assigned', 'picked_up', 'delivered'];

function Timeline({ status }: { status: string }) {
  const current = STEPS.indexOf(status);
  return (
    <View style={{ gap: 6 }}>
      {STEPS.map((step, i) => (
        <View key={step} style={s.row}>
          <Icon name={i <= current ? 'checkmark-circle' : 'ellipse-outline'} color={i <= current ? colors.success : colors.muted} size={18} />
          <Text style={i === current ? s.h2 : s.muted}>{STATUS[step]}</Text>
        </View>
      ))}
    </View>
  );
}

function Order() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { config, user } = useSession();
  const { data: o, error, reload } = useLoad(() => api<OrderDetail>(`/orders/${id}`), [id]);
  const [phone, setPhone] = useState(user?.phone ?? '');
  const { busy, run } = useAction();
  const paying = o?.status === 'pending_payment' && o.payment?.status === 'pending';

  // Tant que le paiement n'est pas confirmé, on revérifie régulièrement.
  useEffect(() => {
    if (!paying) return;
    const t = setInterval(reload, 4000);
    return () => clearInterval(t);
  }, [paying, reload]);

  if (!o) return <Loading error={error} />;
  return (
    <Screen>
      <View style={s.card}>
        <Text style={s.h1}>Commande n° {o.id}</Text>
        <Badge status={o.status} />
        <View style={s.row}>
          <Icon name="location-outline" size={16} color={colors.muted} />
          <Text style={s.muted}>{o.address}</Text>
        </View>
      </View>
      <View style={s.card}>
        {o.items.map((i, n) => (
          <Row key={n} label={`${i.quantity} × ${i.title} (${i.size}, ${i.color})`} value={money(i.unit_price * i.quantity, config.currency)} />
        ))}
        <Row label="Frais de livraison" value={money(o.delivery_total, config.currency)} />
        <Row label="Total" value={money(o.items_total + o.delivery_total, config.currency)} strong />
      </View>

      {o.status === 'pending_payment' && (
        <View style={s.card}>
          <Text style={s.h2}>Payer par Mobile Money</Text>
          {config.momoMode === 'mock' && <Text style={s.muted}>Mode simulation : aucun argent réel. Un numéro finissant par 0000 échoue.</Text>}
          {paying ? (
            <Text>Confirmez le paiement sur le téléphone {o.payment!.phone}…</Text>
          ) : (
            <>
              {o.payment?.status === 'failed' && <Text style={s.price}>Paiement refusé. Réessayez.</Text>}
              <Input keyboardType="phone-pad" value={phone} onChangeText={setPhone} placeholder="Numéro MoMo" />
              <Button title="Payer" variant="accent" icon="phone-portrait-outline" disabled={busy} onPress={() => run(async () => {
                try {
                  await api(`/orders/${o.id}/pay`, 'POST', { phone });
                } finally {
                  await reload();
                }
              })} />
              <Button title="Annuler la commande" variant="outline" disabled={busy} onPress={() => run(async () => {
                await api(`/orders/${o.id}/cancel`, 'POST');
                await reload();
              })} />
            </>
          )}
        </View>
      )}

      {o.deliveries.map((d) => (
        <View key={d.id} style={s.card}>
          <Text style={s.h2}>Colis de {d.seller_name}</Text>
          <Timeline status={d.status} />
          {d.courier_name && <Text>Livreur : {d.courier_name} · {d.courier_phone}</Text>}
          {d.status !== 'delivered' && (
            <Text>Code de réception : <Text style={s.price}>{d.code}</Text> (à donner au livreur quand vous avez le colis)</Text>
          )}
        </View>
      ))}
      <Button title="Actualiser" variant="outline" onPress={reload} />
    </Screen>
  );
}
export default () => <RequireUser><Order /></RequireUser>;
