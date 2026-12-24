import { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSession } from '../../session';
import { Button, Chip, Input, Loading, s, Screen, useAction } from '../../ui';
import type { Role } from '../../types';

const ROLES: [Role, string][] = [['buyer', 'Client'], ['seller', 'Vendeur'], ['courier', 'Livreur']];

export default function Profile() {
  const { user, ready, signIn, signOut, reload } = useSession();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', password: '', role: 'buyer' as Role });
  const { busy, run } = useAction();
  if (!ready) return <Loading />;

  if (user)
    return (
      <Screen>
        <Text style={s.h1}>{user.name}</Text>
        <Text style={s.muted}>{user.phone}</Text>
        {user.role === 'seller' && <Button title="Ma boutique" onPress={() => router.push('/seller')} />}
        {user.role === 'courier' && user.approved && <Button title="Mes livraisons" onPress={() => router.push('/courier')} />}
        {user.role === 'courier' && !user.approved && (
          <View style={s.card}>
            <Text>Compte livreur en attente de validation.</Text>
            <Button title="Actualiser" variant="outline" onPress={() => run(reload)} />
          </View>
        )}
        {user.role === 'admin' && <Button title="Valider les livreurs" onPress={() => router.push('/admin')} />}
        <Button title="Se déconnecter" variant="outline" onPress={() => run(signOut)} />
      </Screen>
    );

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <Screen>
      <Text style={s.h1}>{creating ? 'Créer un compte' : 'Connexion'}</Text>
      {creating && <Input placeholder="Nom" value={form.name} onChangeText={set('name')} />}
      <Input placeholder="Téléphone (ex. +242060000000)" keyboardType="phone-pad" value={form.phone} onChangeText={set('phone')} />
      <Input placeholder="Mot de passe (8 caractères min.)" secureTextEntry value={form.password} onChangeText={set('password')} />
      {creating && <View style={s.row}>{ROLES.map(([r, label]) => <Chip key={r} label={label} active={form.role === r} onPress={() => set('role')(r)} />)}</View>}
      <Button
        title={creating ? 'Créer mon compte' : 'Se connecter'}
        disabled={busy}
        onPress={() =>
          run(() =>
            creating ? signIn('/auth/register', form) : signIn('/auth/login', { phone: form.phone, password: form.password }),
          )
        }
      />
      <Button title={creating ? 'J’ai déjà un compte' : 'Créer un compte'} variant="outline" onPress={() => setCreating(!creating)} />
    </Screen>
  );
}
