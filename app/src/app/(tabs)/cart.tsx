import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../api';
import { money, useSession } from '../../session';
import { useTheme } from '../../theme';
import { Button, Empty, Icon, Loading, Photo, RequireUser, Row, Screen, Text, useAction, useLoad } from '../../ui';
import type { CartItem } from '../../types';

function Cart() {
  const { config, setCart } = useSession();
  const { colors, s } = useTheme();
  const { data, error, setData } = useLoad(async () => {
    const items = await api<CartItem[]>('/cart');
    setCart(items);
    return items;
  });
  const [unchecked, setUnchecked] = useState<number[]>([]);
  const { busy, run } = useAction();
  if (!data) return <Loading error={error} />;
  if (!data.length) return <Empty icon="bag-outline" title="Votre panier est vide." action="Découvrir les articles" onPress={() => router.push('/products')} />;

  const selected = data.filter((i) => !unchecked.includes(i.variant_id));
  const subtotal = selected.reduce((t, i) => t + i.price * i.quantity, 0);
  const delivery = new Set(selected.map((i) => i.seller_id)).size * config.deliveryFee;
  const setQty = (i: CartItem, quantity: number) =>
    run(async () => {
      const next = await api<CartItem[]>(`/cart/${i.variant_id}`, 'PUT', { quantity });
      setData(next);
      setCart(next);
    });
  const step = (label: string, sign: string, disabled: boolean, onPress: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={10} disabled={disabled} onPress={onPress}>
      <Text style={{ fontSize: 16, opacity: disabled ? 0.35 : 1 }}>{sign}</Text>
    </Pressable>
  );

  return (
    <Screen
      footer={<Button title="Payer avec MTN MoMo" variant="momo" disabled={busy || !selected.length} onPress={() => router.push(`/checkout?ids=${selected.map((i) => i.variant_id).join(',')}`)} />}
    >
      {data.map((i) => {
        const on = !unchecked.includes(i.variant_id);
        return (
          <View key={i.variant_id} style={[s.card, { flexDirection: 'row', gap: 13, padding: 11 }]}>
            <View>
              <Pressable onPress={() => router.push(`/product/${i.product_id}`)}>
                <Photo uri={i.images[0]} style={{ width: 86, height: 94, borderRadius: 16 }} />
              </Pressable>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`Sélectionner ${i.title}`}
                hitSlop={8}
                style={{ position: 'absolute', left: 4, top: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}
                onPress={() => setUnchecked(on ? [...unchecked, i.variant_id] : unchecked.filter((x) => x !== i.variant_id))}
              >
                <Icon name={on ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={on ? colors.accent : colors.muted} />
              </Pressable>
            </View>
            <View style={{ flex: 1, justifyContent: 'space-between' }}>
              <View style={s.between}>
                <Text numberOfLines={1} style={{ flex: 1, fontWeight: '600', fontSize: 13.5 }}>{i.title}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={`Retirer ${i.title}`} hitSlop={8} disabled={busy} onPress={() => setQty(i, 0)}>
                  <Icon name="trash-outline" size={17} color={colors.muted} />
                </Pressable>
              </View>
              <Text style={[s.muted, { fontSize: 11 }]}>{i.size} · {i.color}</Text>
              <View style={s.between}>
                <Text style={s.price}>{money(i.price, config.currency)}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13, borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 3 }}>
                  {step('Diminuer', '−', busy || i.quantity <= 1, () => setQty(i, i.quantity - 1))}
                  <Text style={{ fontWeight: '700', fontSize: 13 }}>{i.quantity}</Text>
                  {step('Augmenter', '+', busy || i.quantity >= i.stock, () => setQty(i, i.quantity + 1))}
                </View>
              </View>
            </View>
          </View>
        );
      })}
      <View style={s.card}>
        <Row label="Sous-total" value={money(subtotal, config.currency)} />
        <Row label="Livraison" value={money(delivery, config.currency)} />
        <View style={{ borderTopWidth: 1, borderStyle: 'dashed', borderColor: colors.border, paddingTop: 10 }}>
          <Row label="Total" value={money(subtotal + delivery, config.currency)} strong />
        </View>
      </View>
    </Screen>
  );
}
export default () => <RequireUser><Cart /></RequireUser>;
