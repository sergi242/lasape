import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { api } from '../api';
import { money, useSession } from '../session';
import { Button, colors, Empty, Icon, IconButton, Loading, Photo, RequireUser, Row, s, Screen, useAction, useLoad } from '../ui';
import type { CartItem } from '../types';

function Cart() {
  const { config, setCart } = useSession();
  const { data, error, setData } = useLoad(async () => {
    const items = await api<CartItem[]>('/cart');
    setCart(items);
    return items;
  });
  const [unchecked, setUnchecked] = useState<number[]>([]);
  const { busy, run } = useAction();
  if (!data) return <Loading error={error} />;
  if (!data.length) return <Empty icon="cart-outline" title="Votre panier est vide." action="Découvrir les articles" onPress={() => router.push('/products')} />;

  const selected = data.filter((i) => !unchecked.includes(i.variant_id));
  const subtotal = selected.reduce((t, i) => t + i.price * i.quantity, 0);
  const delivery = new Set(selected.map((i) => i.seller_id)).size * config.deliveryFee;
  const update = (next: CartItem[]) => {
    setData(next);
    setCart(next);
  };
  const setQty = (i: CartItem, quantity: number) => run(async () => update(await api(`/cart/${i.variant_id}`, 'PUT', { quantity })));
  const removeSelected = () =>
    run(async () => {
      let next = data;
      for (const i of selected) next = await api(`/cart/${i.variant_id}`, 'PUT', { quantity: 0 });
      update(next);
    });

  return (
    <Screen
      footer={<Button title="Passer la commande" disabled={busy || !selected.length} onPress={() => router.push(`/checkout?ids=${selected.map((i) => i.variant_id).join(',')}`)} />}
    >
      <Stack.Screen options={{ headerRight: () => <IconButton icon="trash-outline" label="Supprimer la sélection" disabled={busy || !selected.length} onPress={removeSelected} /> }} />
      {data.map((i) => {
        const on = !unchecked.includes(i.variant_id);
        return (
          <View key={i.variant_id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`Sélectionner ${i.title}`}
              hitSlop={8}
              onPress={() => setUnchecked(on ? [...unchecked, i.variant_id] : unchecked.filter((x) => x !== i.variant_id))}
            >
              <Icon name={on ? 'checkbox' : 'square-outline'} size={24} color={on ? colors.accent : colors.muted} />
            </Pressable>
            <Pressable onPress={() => router.push(`/product/${i.product_id}`)}>
              <Photo uri={i.images[0]} style={{ width: 84, height: 96, borderRadius: 12 }} />
            </Pressable>
            <View style={{ flex: 1, gap: 4 }}>
              <Text numberOfLines={2} style={{ fontWeight: '600' }}>{i.title}</Text>
              <Text style={[s.muted, { fontSize: 12 }]}>{i.size} · {i.color}</Text>
              <Text style={s.price}>{money(i.price, config.currency)}</Text>
              <View style={s.row}>
                <IconButton icon="remove" label="Diminuer" disabled={busy || i.quantity <= 1} onPress={() => setQty(i, i.quantity - 1)} />
                <Text style={s.h2}>{i.quantity}</Text>
                <IconButton icon="add" label="Augmenter" disabled={busy || i.quantity >= i.stock} onPress={() => setQty(i, i.quantity + 1)} />
              </View>
            </View>
          </View>
        );
      })}
      <View style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: 12, gap: 8 }}>
        <Row label="Sous-total" value={money(subtotal, config.currency)} />
        <Row label="Livraison" value={money(delivery, config.currency)} />
        <Row label="Total" value={money(subtotal + delivery, config.currency)} strong />
      </View>
    </Screen>
  );
}
export default () => <RequireUser><Cart /></RequireUser>;
