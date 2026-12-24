import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSession } from '../../session';
import { Button, Chip, colors, Icon, IconName, Input, Loading, s, Screen, useAction } from '../../ui';
import type { Role } from '../../types';

const ROLES: [Role, string][] = [['buyer', 'Client'], ['seller', 'Vendeur'], ['courier', 'Livreur']];
const ROLE_NAMES: Record<Role, string> = { buyer: 'Client', seller: 'Vendeur', courier: 'Livreur', admin: 'Administrateur' };

function Item({ icon, title, onPress }: { icon: IconName; title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} style={[s.card, s.between]} onPress={onPress}>
      <View style={s.row}>
        <Icon name={icon} />
        <Text style={s.h2}>{title}</Text>
      </View>
      <Icon name="chevron-forward" color={colors.muted} />
    </Pressable>
  );
}

export default function Profile() {
  const { user, ready, signIn, signOut, reload } = useSession();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', password: '', role: 'buyer' as Role });
  const { busy, run } = useAction();
  if (!ready) return <Loading />;

  if (user)
    return (
      <Screen>
        <View style={[s.card, { alignItems: 'center', paddingVertical: 24 }]}>
          <View style={s.emptyIcon}>
            <Text style={{ fontSize: 30, fontWeight: '800', color: colors.accent }}>{user.name[0]?.toUpperCase()}</Text>
          </View>
          <Text style={s.h1}>{user.name}</Text>
          <Text style={s.muted}>{user.phone} · {ROLE_NAMES[user.role]}</Text>
        </View>
        {user.role === 'seller' && <Item icon="storefront-outline" title="Ma boutique" onPress={() => router.push('/seller')} />}
        {user.role === 'courier' && user.approved && <Item icon="bicycle-outline" title="Mes livraisons" onPress={() => router.push('/courier')} />}
        {user.role === 'courier' && !user.approved && (
          <View style={s.card}>
            <Text>Compte livreur en attente de validation.</Text>
            <Button title="Actualiser" variant="outline" onPress={() => run(reload)} />
          </View>
        )}
        {user.role === 'admin' && <Item icon="shield-checkmark-outline" title="Valider les livreurs" onPress={() => router.push('/admin')} />}
        <Item icon="cube-outline" title="Mes commandes" onPress={() => router.push('/orders')} />
        <Item icon="heart-outline" title="Mes favoris" onPress={() => router.push('/favorites')} />
        <Button title="Se déconnecter" icon="log-out-outline" variant="outline" onPress={() => run(signOut)} />
      </Screen>
    );

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <Screen>
      <Text style={[s.h1, { marginTop: 24 }]}>{creating ? 'Créer un compte' : 'Bon retour !'}</Text>
      <Text style={s.muted}>{creating ? 'Achetez, vendez ou livrez avec La Sape.' : 'Connectez-vous avec votre numéro.'}</Text>
      {creating && <View style={s.row}>{ROLES.map(([r, label]) => <Chip key={r} label={label} active={form.role === r} onPress={() => set('role')(r)} />)}</View>}
      {creating && <Input icon="person-outline" placeholder="Nom" value={form.name} onChangeText={set('name')} />}
      <Input icon="call-outline" placeholder="Téléphone (ex. +242060000000)" keyboardType="phone-pad" value={form.phone} onChangeText={set('phone')} />
      <Input icon="lock-closed-outline" placeholder="Mot de passe (8 caractères min.)" secureTextEntry value={form.password} onChangeText={set('password')} />
      <Button
        title={creating ? 'Créer mon compte' : 'Se connecter'}
        variant="accent"
        disabled={busy}
        onPress={() => run(() => (creating ? signIn('/auth/register', form) : signIn('/auth/login', { phone: form.phone, password: form.password })))}
      />
      <Button title={creating ? 'J’ai déjà un compte' : 'Créer un compte'} variant="outline" onPress={() => setCreating(!creating)} />
    </Screen>
  );
}
