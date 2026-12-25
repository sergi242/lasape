import { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../api';
import { money, useSession } from '../../session';
import { useTheme } from '../../theme';
import { Button, Icon, Input, Loading, RequireUser, RoundButton, Row, Screen, Text, useAction, useLoad } from '../../ui';
import type { OrderDetail } from '../../types';

type Delivery = OrderDetail['deliveries'][number];
const STATUSES = ['preparing', 'ready', 'assigned', 'picked_up', 'delivered'];
const when = (d: string | null) => (d ? new Date(d).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');

function headline(o: OrderDetail) {
  if (o.status === 'pending_payment') return 'En attente\nde paiement';
  if (o.status === 'cancelled') return 'Commande\nannulée';
  if (o.status === 'delivered') return 'Colis livré,\nprofitez-en !';
  if (o.deliveries.some((d) => d.status === 'picked_up')) return 'Votre colis\nest en route';
  return 'Votre colis\nse prépare';
}

function Timeline({ order, delivery: d }: { order: OrderDetail; delivery: Delivery }) {
  const { colors, s } = useTheme();
  const reached = STATUSES.indexOf(d.status);
  const steps: [string, string | null, boolean][] = [
    ['Paiement reçu', order.paid_at, true],
    ['Colis prêt', d.ready_at, reached >= 1],
    ['Livreur trouvé', d.assigned_at, reached >= 2],
    ['En route', d.picked_up_at, reached >= 3],
    ['Livré', d.delivered_at, reached >= 4],
  ];
  return (
    <View style={s.card}>
      {steps.map(([label, date, done], i) => (
        <View key={label} style={{ flexDirection: 'row', gap: 13 }}>
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: done ? colors.second : colors.border, backgroundColor: done ? colors.second : colors.card, alignItems: 'center', justifyContent: 'center' }}>
              {done && <Icon name="checkmark" size={14} color={colors.onSecond} />}
            </View>
            {i < steps.length - 1 && <View style={{ width: 3, flex: 1, minHeight: 14, backgroundColor: done ? colors.second : colors.border }} />}
          </View>
          <View style={{ paddingBottom: 8, flex: 1 }}>
            <Text style={{ fontWeight: '600', fontSize: 13.5, color: done ? colors.primary : colors.muted }}>{label}</Text>
            {!!date && <Text style={[s.muted, { fontSize: 11 }]}>{when(date)}</Text>}
          </View>
        </View>
      ))}
    </View>
  );
}

function Order() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { config, user } = useSession();
  const { colors, s, head } = useTheme();
  const insets = useSafeAreaInsets();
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
  // Barre de progression : la livraison la moins avancée.
  const progress = o.deliveries.length ? Math.min(...o.deliveries.map((d) => STATUSES.indexOf(d.status))) : -1;

  return (
    <Screen
      footer={<Button title="Voir l’adresse sur la carte" icon="map-outline" variant="outline" onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.address)}`)} />}
    >
      <View style={[s.between, { marginTop: insets.top }]}>
        <RoundButton icon="chevron-back" label="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Text style={s.h2}>Suivi</Text>
        <RoundButton icon="refresh" label="Actualiser" onPress={reload} />
      </View>

      <View style={{ backgroundColor: colors.hero, borderRadius: 24, padding: 20, gap: 8 }}>
        <Text style={{ fontFamily: head, fontSize: 28, lineHeight: 33, color: colors.heroInk }}>{headline(o)}</Text>
        <Text style={{ fontSize: 12, color: colors.heroInk }}>Commande n° {o.id} · {when(o.created_at)}</Text>
        {!!o.deliveries.length && (
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
            {[1, 2, 3, 4].map((n) => <View key={n} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.heroInk, opacity: progress >= n ? 1 : 0.28 }} />)}
          </View>
        )}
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
              <Button title="Payer" variant="momo" disabled={busy} onPress={() => run(async () => {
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
        <View key={d.id} style={{ gap: 12 }}>
          {o.deliveries.length > 1 && <Text style={s.h2}>Colis de {d.seller_name}</Text>}
          {d.courier_name && (
            <View style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.second, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontWeight: '700', fontSize: 19, color: colors.onSecond }}>{d.courier_name[0]?.toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '600' }}>{d.courier_name}</Text>
                <Text style={[s.muted, { fontSize: 11 }]}>Votre livreur</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Appeler le livreur" style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 }} onPress={() => Linking.openURL(`tel:${d.courier_phone}`)}>
                <Text style={{ fontWeight: '600', fontSize: 12, color: colors.second }}>Appeler</Text>
              </Pressable>
            </View>
          )}
          <Timeline order={o} delivery={d} />
          {d.status !== 'delivered' && (
            <View style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: colors.yellow, borderRadius: 20, padding: 12, alignItems: 'center' }}>
              <Text style={[s.muted, { fontSize: 12 }]}>Code de réception</Text>
              <Text testID="code" style={{ fontFamily: head, fontSize: 30, letterSpacing: 6, color: colors.accent }}>{d.code}</Text>
              <Text style={[s.muted, { fontSize: 11, textAlign: 'center' }]}>À donner au livreur quand vous avez le colis.</Text>
            </View>
          )}
        </View>
      ))}

      <View style={s.card}>
        {o.items.map((i, n) => <Row key={n} label={`${i.quantity} × ${i.title} (${i.size}, ${i.color})`} value={money(i.unit_price * i.quantity, config.currency)} />)}
        <Row label="Frais de livraison" value={money(o.delivery_total, config.currency)} />
        <Row label="Total" value={money(o.items_total + o.delivery_total, config.currency)} strong />
        <Text style={[s.muted, { fontSize: 12 }]}>Livraison à : {o.address}</Text>
      </View>
    </Screen>
  );
}
export default () => <RequireUser><Order /></RequireUser>;
