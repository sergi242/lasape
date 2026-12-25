import { useState } from 'react';
import { View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSession } from '../session';
import { useTheme } from '../theme';
import { Button, Chip, Input, Logo, Screen, useAction, Text } from '../ui';
import type { Role } from '../types';

const ROLES: [Role, string][] = [['buyer', 'Client'], ['seller', 'Vendeur'], ['courier', 'Livreur']];

export default function Login() {
  const { s } = useTheme();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const { signIn } = useSession();
  const [creating, setCreating] = useState(mode === 'register');
  const [form, setForm] = useState({ name: '', phone: '', password: '', role: 'buyer' as Role });
  const { busy, run } = useAction();
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Screen>
      <Stack.Screen options={{ title: creating ? 'Créer un compte' : 'Connexion' }} />
      <View style={{ alignItems: 'center', paddingVertical: 16 }}><Logo size={34} /></View>
      <Text style={s.muted}>{creating ? 'Achetez, vendez ou livrez.' : 'Connectez-vous avec votre numéro.'}</Text>
      {creating && <View style={s.row}>{ROLES.map(([r, label]) => <Chip key={r} label={label} active={form.role === r} onPress={() => set('role')(r)} />)}</View>}
      {creating && <Input icon="person-outline" placeholder="Nom" value={form.name} onChangeText={set('name')} />}
      <Input icon="call-outline" placeholder="Téléphone (ex. +242060000000)" keyboardType="phone-pad" value={form.phone} onChangeText={set('phone')} />
      <Input icon="lock-closed-outline" placeholder="Mot de passe (8 caractères min.)" secureTextEntry value={form.password} onChangeText={set('password')} />
      <Button
        title={creating ? 'Créer mon compte' : 'Se connecter'}
        disabled={busy}
        onPress={() =>
          run(async () => {
            await (creating ? signIn('/auth/register', form) : signIn('/auth/login', { phone: form.phone, password: form.password }));
            router.dismissTo('/');
          })
        }
      />
      <Button title={creating ? 'J’ai déjà un compte' : 'Créer un compte'} variant="outline" onPress={() => setCreating(!creating)} />
    </Screen>
  );
}
