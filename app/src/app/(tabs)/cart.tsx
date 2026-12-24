import { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../api';
import { money, useSession } from '../../session';
import { Button, Input, Loading, Photo, RequireUser, s, Screen, useAction, useLoad } from '../../ui';
import type { CartItem } from '../../types';

function Cart() {
  const { config, user, reload } = useSession();
  const { data, error, setData } = useLoad(() => api<CartItem[]>('/cart'));
  const [address, setAddress] = useState(user?.address ?? '');
  const { busy, run } = useAction();
  if (!data) return <Loading error={error} />;
  if (!data.length) return <Screen><Text style={s.muted}>Votre panier est vide.</Text></Screen>;

  const items = data.reduce((t, i) => t + i.price * i.quantity, 0);
  const delivery = new Set(data.map((i) => i.seller_id)).size * config.deliveryFee;
  const setQty = (i: CartItem, quantity: number) => run(async () => setData(await api(`/cart/${i.variant_id}`, 'PUT', { quantity })));

  return (
    <Screen>
      {data.map((i) => (
        <View key={i.variant_id} style={[s.card, { flexDirection: 'row' }]}>
          <Photo uri={i.images[0]} style={{ width: 70, height: 90, borderRadius: 8 }} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text>{i.title}</Text>
            <Text style={s.muted}>{i.size} · {i.color}</Text>
            <Text style={s.price}>{money(i.price, config.currency)}</Text>
            <View style={s.row}>
              <Button title="−" variant="outline" disabled={busy} onPress={() => setQty(i, i.quantity - 1)} />
              <Text>{i.quantity}</Text>
              <Button title="+" variant="outline" disabled={busy || i.quantity >= i.stock} onPress={() => setQty(i, i.quantity + 1)} />
              <Button title="Retirer" variant="outline" disabled={busy} onPress={() => setQty(i, 0)} />
            </View>
          </View>
        </View>
      ))}
      <Text>Articles : {money(items, config.currency)}</Text>
      <Text>Livraison : {money(delivery, config.currency)}</Text>
      <Text style={s.h1}>Total : {money(items + delivery, config.currency)}</Text>
      <Input placeholder="Adresse de livraison (quartier, rue, repère)" value={address} onChangeText={setAddress} />
      <Button
        title="Commander"
        disabled={busy || address.trim().length < 5}
        onPress={() =>
          run(async () => {
            const { id } = await api<{ id: number }>('/orders', 'POST', { address });
            setData([]);
            await reload();
            router.push(`/order/${id}`);
          })
        }
      />
    </Screen>
  );
}
export default () => <RequireUser><Cart /></RequireUser>;
