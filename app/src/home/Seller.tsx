import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../api';
import { money, useSession } from '../session';
import { useTheme } from '../theme';
import { Button, Input, Loading, notify, RequireUser, Screen, Text, useAction, useLoad } from '../ui';
import type { Delivery, Product } from '../types';

function Dashboard() {
  const { config, user, reload: reloadUser } = useSession();
  const { s, colors } = useTheme();
  const { data, error } = useLoad(async () => ({
    stats: await api<{ sales: number; items_sold: number; earnings: number }>('/seller/stats'),
    products: await api<Product[]>('/seller/products'),
    deliveries: await api<Delivery[]>('/seller/deliveries'),
  }));
  const [address, setAddress] = useState(user?.address ?? '');
  const { busy, run } = useAction();
  if (!data) return <Loading error={error} />;

  const toPrepare = data.deliveries.filter((d) => d.status === 'preparing').length;
  const soldOut = data.products.filter((p) => p.stock === 0).length;
  const tile = (label: string, value: string | number) => (
    <View key={label} style={[s.card, { flexGrow: 1, flexBasis: '45%' }]}>
      <Text style={[s.muted, { fontSize: 12 }]}>{label}</Text>
      <Text style={[s.price, { fontSize: 22 }]}>{value}</Text>
    </View>
  );

  return (
    <Screen>
      <View style={{ backgroundColor: colors.hero, borderRadius: 24, padding: 20, gap: 4 }}>
        <Text style={{ color: colors.heroInk, fontSize: 12 }}>Vos gains</Text>
        <Text style={[s.h1, { color: colors.heroInk, fontSize: 32, lineHeight: 42 }]}>{money(data.stats.earnings, config.currency)}</Text>
        <Text style={{ color: colors.heroInk, fontSize: 12 }}>Ventes : {money(data.stats.sales, config.currency)}, commission déduite</Text>
      </View>
      <View style={[s.row, { alignItems: 'stretch' }]}>
        {[tile('À préparer', toPrepare), tile('Articles vendus', data.stats.items_sold), tile('Articles en ligne', data.products.length), tile('Épuisés', soldOut)]}
      </View>
      {toPrepare > 0 && <Button title="Voir les commandes à préparer" onPress={() => router.push('/sales')} />}
      <View style={s.card}>
        <Text style={s.h2}>Adresse de collecte</Text>
        <Input icon="location-outline" placeholder="Adresse de collecte pour les livreurs" value={address} onChangeText={setAddress} />
        <Button title="Enregistrer l’adresse" variant="outline" disabled={busy || address.trim().length < 5} onPress={() => run(async () => {
          await api('/me', 'PUT', { address });
          await reloadUser();
          notify('Adresse enregistrée');
        })} />
      </View>
    </Screen>
  );
}
export default () => <RequireUser><Dashboard /></RequireUser>;
