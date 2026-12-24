import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../api';
import { money, useSession } from '../../session';
import { Button, Empty, IconButton, Input, Loading, Photo, RequireUser, Row, s, Screen, useAction, useLoad } from '../../ui';
import type { CartItem } from '../../types';

function Cart() {
  const { config, user, reload, setCart } = useSession();
  const { data, error, setData } = useLoad(async () => {
    const items = await api<CartItem[]>('/cart');
    setCart(items);
    return items;
  });
  const [address, setAddress] = useState(user?.address ?? '');
  const { busy, run } = useAction();
  if (!data) return <Loading error={error} />;
  if (!data.length) return <Empty icon="bag-outline" title="Votre panier est vide." action="Découvrir les articles" onPress={() => router.push('/')} />;

  const count = data.reduce((t, i) => t + i.quantity, 0);
  const items = data.reduce((t, i) => t + i.price * i.quantity, 0);
  const delivery = new Set(data.map((i) => i.seller_id)).size * config.deliveryFee;
  const setQty = (i: CartItem, quantity: number) =>
    run(async () => {
      const next = await api<CartItem[]>(`/cart/${i.variant_id}`, 'PUT', { quantity });
      setData(next);
      setCart(next);
    });

  return (
    <Screen
      footer={
        <>
          <Row label="Total" value={money(items + delivery, config.currency)} strong />
          <Button
            title="Commander"
            variant="accent"
            disabled={busy || address.trim().length < 5}
            onPress={() =>
              run(async () => {
                const { id } = await api<{ id: number }>('/orders', 'POST', { address });
                setData([]);
                setCart([]);
                await reload();
                router.push(`/order/${id}`);
              })
            }
          />
        </>
      }
    >
      {data.map((i) => (
        <View key={i.variant_id} style={[s.card, { flexDirection: 'row', gap: 12 }]}>
          <Pressable onPress={() => router.push(`/product/${i.product_id}`)}>
            <Photo uri={i.images[0]} style={{ width: 84, height: 108, borderRadius: 10 }} />
          </Pressable>
          <View style={{ flex: 1, justifyContent: 'space-between' }}>
            <View style={s.between}>
              <Text numberOfLines={2} style={{ flex: 1 }}>{i.title}</Text>
              <IconButton icon="trash-outline" label="Retirer" disabled={busy} onPress={() => setQty(i, 0)} />
            </View>
            <Text style={s.muted}>{i.size} · {i.color}</Text>
            <View style={s.between}>
              <Text style={s.price}>{money(i.price, config.currency)}</Text>
              <View style={s.row}>
                <IconButton icon="remove" label="Diminuer" disabled={busy || i.quantity <= 1} onPress={() => setQty(i, i.quantity - 1)} />
                <Text style={s.h2}>{i.quantity}</Text>
                <IconButton icon="add" label="Augmenter" disabled={busy || i.quantity >= i.stock} onPress={() => setQty(i, i.quantity + 1)} />
              </View>
            </View>
          </View>
        </View>
      ))}
      <View style={s.card}>
        <Text style={s.h2}>Livraison</Text>
        <Input icon="location-outline" placeholder="Adresse de livraison (quartier, rue, repère)" value={address} onChangeText={setAddress} />
      </View>
      <View style={s.card}>
        <Row label={`Articles (${count})`} value={money(items, config.currency)} />
        <Row label="Frais de livraison" value={money(delivery, config.currency)} />
      </View>
    </Screen>
  );
}
export default () => <RequireUser><Cart /></RequireUser>;
