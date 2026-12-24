import { useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { api } from '../../api';
import { money, useSession } from '../../session';
import { Badge, Button, colors, Icon, Input, Loading, RequireUser, Row, s, Screen, useAction, useLoad } from '../../ui';
import type { OrderDetail } from '../../types';

const when = (d: string | null) => (d ? new Date(d).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');

function Timeline({ order, delivery: d }: { order: OrderDetail; delivery: OrderDetail['deliveries'][number] }) {
  const steps: [string, string | null, boolean][] = [
    ['Commande confirmée', order.paid_at, true],
    ['Colis prêt chez le vendeur', d.ready_at, d.status !== 'preparing'],
    ['Livreur trouvé', d.assigned_at, ['assigned', 'picked_up', 'delivered'].includes(d.status)],
    ['En cours de livraison', d.picked_up_at, ['picked_up', 'delivered'].includes(d.status)],
    ['Livré', d.delivered_at, d.status === 'delivered'],
  ];
  return (
    <View>
      {steps.map(([label, date, done], i) => (
        <View key={label} style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ alignItems: 'center' }}>
            <Icon name={done ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={done ? colors.accent : colors.border} />
            {i < steps.length - 1 && <View style={{ width: 2, flex: 1, minHeight: 18, backgroundColor: done ? colors.accent : colors.border }} />}
          </View>
          <View style={{ paddingBottom: 12, flex: 1 }}>
            <Text style={{ fontWeight: done ? '700' : '400', color: done ? colors.primary : colors.muted }}>{label}</Text>
            {!!date && <Text style={[s.muted, { fontSize: 12 }]}>{when(date)}</Text>}
          </View>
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
  const open = o && (o.status === 'paid' || paying);

  // Suivi en direct tant que la commande est en cours.
  useEffect(() => {
    if (!open) return;
    const t = setInterval(reload, paying ? 4000 : 15000);
    return () => clearInterval(t);
  }, [open, paying, reload]);

  if (!o) return <Loading error={error} />;
  return (
    <Screen
      footer={<Button title="Voir sur la carte" icon="map-outline" onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.address)}`)} />}
    >
      <View style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.soft }]}>
        <Icon name="cube" size={40} color="#b7874b" />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.h2}>Commande n° {o.id}</Text>
          <Text style={s.muted}>Passée le {when(o.created_at)}</Text>
          <Badge status={o.status} />
        </View>
      </View>

      {o.status === 'pending_payment' && (
        <View style={s.card}>
          <Text style={s.h2}>Payer par Mobile Money</Text>
          {paying ? (
            <Text>Confirmez le paiement sur le téléphone {o.payment!.phone}…</Text>
          ) : (
            <>
              {o.payment?.status === 'failed' && <Text style={{ color: colors.danger, fontWeight: '700' }}>Paiement refusé. Réessayez.</Text>}
              <Input keyboardType="phone-pad" value={phone} onChangeText={setPhone} placeholder="Numéro MoMo" />
              <Button title="Payer" disabled={busy} onPress={() => run(async () => {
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
          <Timeline order={o} delivery={d} />
          {d.courier_name && <Text>Livreur : {d.courier_name} · {d.courier_phone}</Text>}
          {d.status !== 'delivered' && (
            <View style={{ backgroundColor: colors.accentSoft, borderRadius: 12, padding: 12, gap: 4 }}>
              <Text>Code de réception : <Text style={{ fontSize: 20, fontWeight: '900', color: colors.accent }}>{d.code}</Text></Text>
              <Text style={[s.muted, { fontSize: 12 }]}>À donner au livreur quand vous avez le colis.</Text>
            </View>
          )}
        </View>
      ))}

      <View style={s.card}>
        {o.items.map((i, n) => <Row key={n} label={`${i.quantity} × ${i.title} (${i.size}, ${i.color})`} value={money(i.unit_price * i.quantity, config.currency)} />)}
        <Row label="Frais de livraison" value={money(o.delivery_total, config.currency)} />
        <Row label="Total" value={money(o.items_total + o.delivery_total, config.currency)} strong />
        <Text style={s.muted}>Livraison à : {o.address}</Text>
      </View>
    </Screen>
  );
}
export default () => <RequireUser><Order /></RequireUser>;
