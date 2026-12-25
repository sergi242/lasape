import { View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../api';
import { money, useSession } from '../../session';
import { useTheme } from '../../theme';
import { Button, Input, Loading, RequireUser, Screen, STATUS, useAction, useLoad, Text } from '../../ui';
import { useState } from 'react';
import type { Delivery, Product } from '../../types';

function Shop() {
  const { s } = useTheme();
  const { config, user, reload: reloadUser } = useSession();
  const { data, error, reload } = useLoad(async () => ({
    stats: await api<{ sales: number; items_sold: number; earnings: number }>('/seller/stats'),
    products: await api<Product[]>('/seller/products'),
    deliveries: await api<Delivery[]>('/seller/deliveries'),
  }));
  const [address, setAddress] = useState(user?.address ?? '');
  const { busy, run } = useAction();
  if (!data) return <Loading error={error} />;

  return (
    <Screen>
      <View style={s.card}>
        <Text>Ventes : {money(data.stats.sales, config.currency)} ({data.stats.items_sold} articles)</Text>
        <Text style={s.price}>Vos gains : {money(data.stats.earnings, config.currency)}</Text>
      </View>
      <Input icon="location-outline" placeholder="Adresse de collecte pour les livreurs" value={address} onChangeText={setAddress} />
      <Button title="Enregistrer l’adresse" variant="outline" disabled={busy || address.trim().length < 5} onPress={() => run(async () => {
        await api('/me', 'PUT', { address });
        await reloadUser();
      })} />

      <Text style={s.h2}>Commandes à préparer</Text>
      {!data.deliveries.length && <Text style={s.muted}>Aucune commande.</Text>}
      {data.deliveries.map((d) => (
        <View key={d.id} style={s.card}>
          <Text>Commande n° {d.order_id} — {STATUS[d.status]}</Text>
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

      <Text style={s.h2}>Mes articles</Text>
      <Button title="+ Ajouter un article" onPress={() => router.push('/seller/edit')} />
      {data.products.map((p) => (
        <View key={p.id} style={s.card}>
          <Text>{p.title}</Text>
          <Text style={s.muted}>{money(p.price, config.currency)} · stock {p.stock}</Text>
          <View style={s.row}>
            <Button title="Modifier" variant="outline" onPress={() => router.push(`/seller/edit?id=${p.id}`)} />
            <Button title="Retirer" variant="outline" disabled={busy} onPress={() => run(async () => {
              await api(`/products/${p.id}`, 'DELETE');
              await reload();
            })} />
          </View>
        </View>
      ))}
    </Screen>
  );
}
export default () => <RequireUser><Shop /></RequireUser>;
