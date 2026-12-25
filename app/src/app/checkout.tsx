import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../api';
import { money, useSession } from '../session';
import { useTheme } from '../theme';
import { Button, Icon, Input, Loading, notify, RequireUser, Row, Screen, useAction, useLoad, Text } from '../ui';
import type { CartItem } from '../types';

const STEPS = ['Livraison', 'Paiement', 'Vérification'];

function Checkout() {
  const { colors, s } = useTheme();
  const { ids } = useLocalSearchParams<{ ids: string }>();
  const { config, user, reload, setCart } = useSession();
  const variantIds = (ids ?? '').split(',').map(Number);
  const cart = useLoad(() => api<CartItem[]>('/cart'), [ids]);
  const [step, setStep] = useState(0);
  const [address, setAddress] = useState(user?.address ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const { busy, run } = useAction();
  if (!cart.data) return <Loading error={cart.error} />;

  const items = cart.data.filter((i) => variantIds.includes(i.variant_id));
  const subtotal = items.reduce((t, i) => t + i.price * i.quantity, 0);
  const delivery = new Set(items.map((i) => i.seller_id)).size * config.deliveryFee;
  const total = subtotal + delivery;
  const valid = step === 0 ? address.trim().length >= 5 : step === 1 ? /^\+?\d{8,15}$/.test(phone.trim()) : items.length > 0;

  const pay = () =>
    run(async () => {
      const { id } = await api<{ id: number }>('/orders', 'POST', { address, variantIds });
      // La commande existe : si le paiement échoue, l'écran de suivi permet de réessayer.
      try {
        await api(`/orders/${id}/pay`, 'POST', { phone: phone.trim() });
      } catch (e) {
        notify((e as Error).message);
      }
      setCart(await api<CartItem[]>('/cart'));
      await reload();
      router.replace(`/order/${id}`);
    });

  return (
    <Screen
      footer={
        <Button
          title={step === 2 ? `Payer • ${money(total, config.currency)}` : 'Continuer'}
          variant={step === 2 ? 'momo' : 'primary'}
          disabled={busy || !valid}
          onPress={() => (step === 2 ? pay() : setStep(step + 1))}
        />
      }
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8 }}>
        {STEPS.map((label, i) => (
          <Text key={label} accessibilityRole="button" style={{ alignItems: 'center', textAlign: 'center' }} onPress={() => i < step && setStep(i)}>
            <Text style={{ fontSize: 18, fontWeight: '900', color: i <= step ? colors.accent : colors.muted }}>{i < step ? '✓' : i + 1}</Text>
            {'\n'}
            <Text style={{ fontSize: 12, color: i === step ? colors.accent : colors.muted, fontWeight: i === step ? '800' : '400' }}>{label}</Text>
          </Text>
        ))}
      </View>

      {step === 0 && (
        <>
          <Text style={s.h2}>Adresse de livraison</Text>
          <Input icon="location-outline" placeholder="Quartier, rue, repère" value={address} onChangeText={setAddress} />
        </>
      )}
      {step === 1 && (
        <>
          <Text style={s.h2}>Moyen de paiement</Text>
          <View style={[s.card, s.between, { borderColor: colors.accent }]}>
            <View style={s.row}>
              <Icon name="checkmark-circle" color={colors.accent} />
              <Text style={{ fontWeight: '700' }}>MTN Mobile Money</Text>
            </View>
            <Text style={{ backgroundColor: '#ffc21a', color: '#14120a', fontWeight: '900', fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' }}>MoMo</Text>
          </View>
          <View style={[s.card, s.between, { opacity: 0.5 }]}>
            <View style={s.row}>
              <Icon name="ellipse-outline" color={colors.muted} />
              <Text>Airtel Money</Text>
            </View>
            <Text style={s.muted}>Bientôt</Text>
          </View>
          <Input icon="call-outline" placeholder="Numéro MoMo" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
          {config.momoMode === 'mock' && <Text style={s.muted}>Mode simulation : aucun argent réel. Un numéro finissant par 0000 échoue.</Text>}
        </>
      )}
      {step === 2 && (
        <>
          <View style={s.card}>
            {items.map((i) => <Row key={i.variant_id} label={`${i.quantity} × ${i.title} (${i.size})`} value={money(i.price * i.quantity, config.currency)} />)}
            <Row label="Livraison" value={money(delivery, config.currency)} />
            <Row label="Total" value={money(total, config.currency)} strong />
          </View>
          <View style={s.card}>
            <Text style={s.muted}>Livraison à : {address}</Text>
            <Text style={s.muted}>Paiement MoMo : {phone}</Text>
          </View>
        </>
      )}
    </Screen>
  );
}
export default () => <RequireUser><Checkout /></RequireUser>;
