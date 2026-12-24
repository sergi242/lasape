import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { API_URL } from './api';
import { useSession } from './session';

export const colors = {
  primary: '#0b1533', accent: '#0654e0', accentSoft: '#e8efff', navy: '#0a1f5c', yellow: '#ffc21a', danger: '#e53238',
  muted: '#6b7280', border: '#e6e8ef', bg: '#ffffff', card: '#ffffff', soft: '#f3f5fa', success: '#1f8a5b',
};

export type IconName = React.ComponentProps<typeof Ionicons>['name'];
export const Icon = ({ name, size = 20, color = colors.primary }: { name: IconName; size?: number; color?: string }) => (
  <Ionicons name={name} size={size} color={color} />
);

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

// `footer` reste collé en bas de l'écran (bouton principal).
export function Screen({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer && (
        <View style={s.footer}>
          <View style={s.footerInner}>{footer}</View>
        </View>
      )}
    </View>
  );
}

export function Loading({ error }: { error?: string }) {
  return <View style={s.center}>{error ? <Text style={s.muted}>{error}</Text> : <ActivityIndicator color={colors.accent} />}</View>;
}

export function Empty({ icon, title, action, onPress }: { icon: IconName; title: string; action?: string; onPress?: () => void }) {
  return (
    <View style={[s.center, { paddingVertical: 64 }]}>
      <View style={s.emptyIcon}><Icon name={icon} size={34} color={colors.accent} /></View>
      <Text style={[s.muted, { textAlign: 'center' }]}>{title}</Text>
      {action && onPress && <Button title={action} onPress={onPress} />}
    </View>
  );
}

export function Button({ title, onPress, disabled, variant = 'primary', icon }: {
  title: string; onPress: () => void; disabled?: boolean; variant?: 'primary' | 'outline' | 'white'; icon?: IconName;
}) {
  const outline = variant === 'outline';
  const tint = outline ? colors.accent : variant === 'white' ? colors.navy : '#fff';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.button, outline && s.outline, variant === 'white' && { backgroundColor: '#fff' }, pressed && { opacity: 0.8 }, disabled && { opacity: 0.4 }]}
    >
      {icon && <Icon name={icon} size={18} color={tint} />}
      <Text style={[s.buttonText, { color: tint }]}>{title}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, disabled, color }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean; color?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled} hitSlop={8} style={[s.iconButton, disabled && { opacity: 0.35 }]}>
      <Icon name={icon} size={18} color={color} />
    </Pressable>
  );
}

export function Input({ icon, ...props }: TextInputProps & { icon?: IconName }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[s.inputBox, focused && { borderColor: colors.primary }, props.style]}>
      {icon && <Icon name={icon} size={18} color={colors.muted} />}
      <TextInput
        placeholderTextColor={colors.muted}
        {...props}
        onFocus={(e) => { setFocused(true); props.onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); props.onBlur?.(e); }}
        // Le contour du navigateur est remplacé par la bordure du cadre.
        style={[s.input, Platform.OS === 'web' && ({ outlineWidth: 0 } as object), props.multiline && { minHeight: 90, textAlignVertical: 'top' }]}
      />
    </View>
  );
}

export function Chip({ label, active, onPress, disabled }: { label: string; active?: boolean; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityState={{ selected: active, disabled }} disabled={disabled} onPress={onPress} style={[s.chip, active && s.chipActive, disabled && { opacity: 0.35 }]}>
      <Text style={{ color: active ? '#fff' : colors.primary, fontWeight: active ? '600' : '400', textDecorationLine: disabled ? 'line-through' : 'none' }}>{label}</Text>
    </Pressable>
  );
}

export function Photo({ uri, style }: { uri?: string; style: object }) {
  if (!uri) return <View style={[style, s.photoEmpty]}><Icon name="shirt-outline" size={32} color={colors.muted} /></View>;
  return <Image source={{ uri: API_URL + uri }} style={style} resizeMode="cover" />;
}

export function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={s.between}>
      <Text style={strong ? s.h2 : s.muted}>{label}</Text>
      <Text style={strong ? s.h2 : undefined}>{value}</Text>
    </View>
  );
}

export function Badge({ status }: { status: string }) {
  const tone = status === 'delivered' ? colors.success : status === 'cancelled' ? colors.muted : colors.accent;
  return (
    <View style={[s.badge, { borderColor: tone }]}>
      <Text style={{ color: tone, fontSize: 12, fontWeight: '600' }}>{STATUS[status]}</Text>
    </View>
  );
}

export function Logo({ size = 24, light }: { size?: number; light?: boolean }) {
  return (
    <Text style={{ fontSize: size, fontWeight: '900', letterSpacing: -0.5, color: light ? '#fff' : colors.navy }}>
      La<Text style={{ color: light ? colors.yellow : colors.accent }}>Sape</Text>
    </Text>
  );
}

// En-tête bleu nuit des écrans d'accueil et de compte.
export function NavyHeader({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient colors={[colors.navy, '#0b3aa8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingTop: insets.top + 12, paddingBottom: 14, paddingHorizontal: 16 }}>
      <View style={{ width: '100%', maxWidth: 1100, alignSelf: 'center', gap: 12 }}>{children}</View>
    </LinearGradient>
  );
}

export function CartButton({ color = colors.primary }: { color?: string }) {
  const { cartCount } = useSession();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Panier" hitSlop={8} onPress={() => router.push('/cart')} style={{ padding: 4 }}>
      <Icon name="cart-outline" size={24} color={color} />
      {!!cartCount && <Text style={s.count}>{cartCount}</Text>}
    </Pressable>
  );
}

export function RequireUser({ children }: { children: React.ReactNode }) {
  const { user, ready } = useSession();
  if (!ready) return <Loading />;
  if (user) return <>{children}</>;
  return <Empty icon="person-outline" title="Connectez-vous pour continuer." action="Se connecter" onPress={() => router.push('/welcome')} />;
}

export const s = StyleSheet.create({
  screen: { padding: 16, gap: 12, width: '100%', maxWidth: 720, alignSelf: 'center' },
  footer: { backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border, padding: 12 },
  footerInner: { width: '100%', maxWidth: 688, alignSelf: 'center', gap: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  emptyIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  h1: { fontSize: 22, fontWeight: '800', color: colors.primary },
  h2: { fontSize: 16, fontWeight: '700', color: colors.primary },
  price: { fontSize: 16, fontWeight: '800', color: colors.primary },
  old: { fontSize: 12, color: colors.muted, textDecorationLine: 'line-through' },
  link: { color: colors.accent, fontWeight: '700' },
  muted: { color: colors.muted },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 14, gap: 8, borderWidth: 1, borderColor: colors.border },
  button: { flexDirection: 'row', justifyContent: 'center', gap: 8, backgroundColor: colors.accent, borderRadius: 28, paddingVertical: 14, paddingHorizontal: 20, alignItems: 'center' },
  outline: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.accent },
  buttonText: { color: '#fff', fontWeight: '700' },
  iconButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  inputBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 12 },
  input: { flex: 1, minWidth: 0, paddingVertical: 12, fontSize: 16, color: colors.primary },
  chip: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14 },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  badge: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 12, paddingVertical: 3, paddingHorizontal: 10 },
  count: { position: 'absolute', top: -2, right: -4, minWidth: 18, textAlign: 'center', fontSize: 11, fontWeight: '800', color: '#fff', backgroundColor: colors.danger, borderRadius: 9, overflow: 'hidden', paddingHorizontal: 4 },
  photoEmpty: { backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
});

export const STATUS: Record<string, string> = {
  pending_payment: 'En attente de paiement', paid: 'Payée', delivered: 'Livrée', cancelled: 'Annulée',
  preparing: 'En préparation', ready: 'Prête, cherche un livreur', assigned: 'Livreur en route vers le vendeur', picked_up: 'En cours de livraison',
};
