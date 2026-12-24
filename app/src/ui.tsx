import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { API_URL } from './api';
import { useSession } from './session';

export const colors = { primary: '#111111', accent: '#E0245E', muted: '#777', border: '#e5e5e5', bg: '#fff', soft: '#f6f6f6' };

export const notify = (message: string) => (Platform.OS === 'web' ? window.alert(message) : Alert.alert(message));

// Exécute une action et affiche l'erreur éventuelle.
export function useAction() {
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

// Recharge les données à chaque affichage de l'écran.
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      setData(await fn());
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }, deps);
  useFocusEffect(useCallback(() => void load(), [load]));
  return { data, error, reload: load, setData };
}

export function Screen({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Loading({ error }: { error?: string }) {
  return <View style={s.center}>{error ? <Text style={s.muted}>{error}</Text> : <ActivityIndicator color={colors.primary} />}</View>;
}

export function Button({ title, onPress, disabled, variant = 'primary' }: { title: string; onPress: () => void; disabled?: boolean; variant?: 'primary' | 'outline' }) {
  const outline = variant === 'outline';
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} style={[s.button, outline && s.outline, disabled && { opacity: 0.4 }]}>
      <Text style={[s.buttonText, outline && { color: colors.primary }]}>{title}</Text>
    </Pressable>
  );
}

export function Input(props: TextInputProps) {
  return <TextInput placeholderTextColor={colors.muted} {...props} style={[s.input, props.multiline && { minHeight: 90 }, props.style]} />;
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
      <Text style={{ color: active ? '#fff' : colors.primary }}>{label}</Text>
    </Pressable>
  );
}

export function Photo({ uri, style }: { uri?: string; style: object }) {
  if (!uri) return <View style={[style, s.center, { backgroundColor: colors.soft }]}><Text style={{ fontSize: 32 }}>👕</Text></View>;
  return <Image source={{ uri: API_URL + uri }} style={style} resizeMode="cover" />;
}

export function NeedLogin() {
  return (
    <View style={s.center}>
      <Text style={s.muted}>Connectez-vous pour continuer.</Text>
      <Button title="Se connecter" onPress={() => router.push('/profile')} />
    </View>
  );
}

export function RequireUser({ children }: { children: React.ReactNode }) {
  const { user, ready } = useSession();
  if (!ready) return <Loading />;
  return user ? <>{children}</> : <NeedLogin />;
}

export const s = StyleSheet.create({
  screen: { padding: 16, gap: 12, width: '100%', maxWidth: 720, alignSelf: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  h1: { fontSize: 22, fontWeight: '700' },
  h2: { fontSize: 17, fontWeight: '600', marginTop: 8 },
  price: { fontSize: 16, fontWeight: '700', color: colors.accent },
  muted: { color: colors.muted },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, gap: 6 },
  button: { backgroundColor: colors.primary, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 18, alignItems: 'center' },
  outline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.primary },
  buttonText: { color: '#fff', fontWeight: '600' },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, fontSize: 16 },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingVertical: 7, paddingHorizontal: 14 },
});

export const STATUS: Record<string, string> = {
  pending_payment: 'En attente de paiement', paid: 'Payée', delivered: 'Livrée', cancelled: 'Annulée',
  preparing: 'En préparation', ready: 'Prête, cherche un livreur', assigned: 'Livreur en route vers le vendeur', picked_up: 'En cours de livraison',
};
