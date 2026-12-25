import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSession } from '../session';
import { useTheme } from '../theme';
import { Button, Icon, IconName, Input, Logo, Screen, useAction, Text } from '../ui';
import type { Role } from '../types';

const ROLES: [Role, string, string, IconName][] = [
  ['buyer', 'Client', 'J’achète des vêtements', 'bag-handle'],
  ['seller', 'Vendeur', 'Je vends mes articles', 'storefront'],
  ['courier', 'Livreur', 'Je livre les colis', 'bicycle'],
];

export default function Login() {
  const { colors, s } = useTheme();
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
      <Text style={s.muted}>{creating ? 'Choisissez votre profil. Il définit votre espace.' : 'Connectez-vous avec votre numéro.'}</Text>
      {creating && ROLES.map(([r, label, description, icon]) => {
        const on = form.role === r;
        return (
          <Pressable
            key={r}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={label}
            onPress={() => set('role')(r)}
            style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 13, borderWidth: 2, borderColor: on ? colors.accent : colors.card }]}
          >
            <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: on ? colors.accent : colors.soft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={icon} size={22} color={on ? colors.onAccent : colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '600' }}>{label}</Text>
              <Text style={[s.muted, { fontSize: 12 }]}>{description}</Text>
            </View>
            <Icon name={on ? 'checkmark-circle' : 'ellipse-outline'} color={on ? colors.accent : colors.muted} />
          </Pressable>
        );
      })}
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
