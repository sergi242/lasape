import { useCallback, useState } from 'react';
import {
  ActivityIndicator, Alert, Image, ImageStyle, Platform, Pressable, ScrollView, StyleProp, StyleSheet, Text as RNText,
  TextInput, TextInputProps, TextProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { API_URL } from './api';
import { useSession } from './session';
import { fonts, useTheme } from './theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];
export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color?: string }) {
  const { colors } = useTheme();
  return <Ionicons name={name} size={size} color={color ?? colors.primary} />;
}

// Texte de l'application : Poppins et couleur du thème par défaut.
export function Text({ style, ...props }: TextProps) {
  const { colors } = useTheme();
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  const weight = Number(flat.fontWeight === 'bold' ? 700 : flat.fontWeight ?? 400);
  const family = flat.fontFamily ?? (weight >= 700 ? fonts.bold : weight >= 500 ? fonts.semi : fonts.regular);
  return <RNText {...props} style={[{ color: colors.primary }, flat, { fontFamily: family, fontWeight: 'normal' }]} />;
}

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
  const { colors, s } = useTheme();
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
  const { colors, s } = useTheme();
  return <View style={s.center}>{error ? <Text style={s.muted}>{error}</Text> : <ActivityIndicator color={colors.accent} />}</View>;
}

export function Empty({ icon, title, action, onPress }: { icon: IconName; title: string; action?: string; onPress?: () => void }) {
  const { colors, s } = useTheme();
  return (
    <View style={[s.center, { paddingVertical: 64 }]}>
      <View style={s.emptyIcon}><Icon name={icon} size={34} color={colors.accent} /></View>
      <Text style={[s.muted, { textAlign: 'center' }]}>{title}</Text>
      {action && onPress && <Button title={action} onPress={onPress} />}
    </View>
  );
}

export function Button({ title, onPress, disabled, variant = 'primary', icon }: {
  title: string; onPress: () => void; disabled?: boolean; variant?: 'primary' | 'outline' | 'momo'; icon?: IconName;
}) {
  const { colors, s } = useTheme();
  const look = {
    primary: { bg: colors.second, ink: colors.onSecond, border: colors.second },
    outline: { bg: 'transparent', ink: colors.second, border: colors.second },
    momo: { bg: '#ffc21a', ink: '#14120a', border: '#ffc21a' },
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.button, { backgroundColor: look.bg, borderWidth: 1.5, borderColor: look.border }, pressed && { opacity: 0.8 }, disabled && { opacity: 0.45 }]}
    >
      {icon && <Icon name={icon} size={18} color={look.ink} />}
      <Text style={[s.buttonText, { color: look.ink }]}>{title}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, disabled, color }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean; color?: string }) {
  const { s } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled} hitSlop={8} style={[s.iconButton, disabled && { opacity: 0.35 }]}>
      <Icon name={icon} size={18} color={color} />
    </Pressable>
  );
}

export function RoundButton({ icon, label, onPress, color, badge }: { icon: IconName; label: string; onPress: () => void; color?: string; badge?: number }) {
  const { s } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.round}>
      <Icon name={icon} size={21} color={color} />
      {!!badge && <Text style={s.count}>{badge}</Text>}
    </Pressable>
  );
}

export function Input({ icon, ...props }: TextInputProps & { icon?: IconName }) {
  const { colors, s } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[s.inputBox, focused && { borderColor: colors.accent }, props.style]}>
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
  const { colors, s } = useTheme();
  return (
    <Pressable accessibilityState={{ selected: active, disabled }} disabled={disabled} onPress={onPress} style={[s.chip, active && s.chipActive, disabled && { opacity: 0.35 }]}>
      <Text style={{ fontSize: 13, color: active ? colors.onAccent : colors.primary, fontWeight: active ? '600' : '400', textDecorationLine: disabled ? 'line-through' : 'none' }}>{label}</Text>
    </Pressable>
  );
}

export function Photo({ uri, style }: { uri?: string | null; style: StyleProp<ImageStyle> }) {
  const { colors, s } = useTheme();
  if (!uri) return <View style={[style as ViewStyle, s.photoEmpty]}><Icon name="shirt-outline" size={28} color={colors.muted} /></View>;
  return <Image source={{ uri: API_URL + uri }} style={style} resizeMode="cover" />;
}

// Frise inspirée du pagne.
export function WaxStrip() {
  const { dark } = useTheme();
  return <Image source={dark ? require('../assets/photos/wax-night.png') : require('../assets/photos/wax-day.png')} resizeMode="repeat" style={{ width: '100%', height: 10 }} />;
}

export function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  const { s } = useTheme();
  return (
    <View style={s.between}>
      <Text style={strong ? s.h2 : [s.muted, { fontSize: 13, flex: 1 }]}>{label}</Text>
      <Text style={strong ? [s.price, { fontSize: 21 }] : { fontSize: 13 }}>{value}</Text>
    </View>
  );
}

export function Badge({ status }: { status: string }) {
  const { colors, s } = useTheme();
  const tone = status === 'delivered' ? colors.success : status === 'cancelled' ? colors.muted : colors.accent;
  return (
    <View style={[s.badge, { borderColor: tone }]}>
      <Text style={{ color: tone, fontSize: 11, fontWeight: '600' }}>{STATUS[status]}</Text>
    </View>
  );
}

export function Logo({ size = 29, color }: { size?: number; color?: string }) {
  const { colors, head } = useTheme();
  return (
    <Text style={{ fontFamily: head, fontSize: size, lineHeight: size * 1.3, color: color ?? colors.logo }}>
      La Sape<Text style={{ fontFamily: head, fontSize: size, color: color ?? colors.accent }}>.</Text>
    </Text>
  );
}

export function CartButton() {
  const { cartCount } = useSession();
  return <RoundButton icon="bag-outline" label="Panier" badge={cartCount} onPress={() => router.push('/cart')} />;
}

export function RequireUser({ children }: { children: React.ReactNode }) {
  const { user, ready } = useSession();
  if (!ready) return <Loading />;
  if (user) return <>{children}</>;
  return <Empty icon="person-outline" title="Connectez-vous pour continuer." action="Se connecter" onPress={() => router.push('/welcome')} />;
}

export const STATUS: Record<string, string> = {
  pending_payment: 'En attente de paiement', paid: 'Payée', delivered: 'Livrée', cancelled: 'Annulée',
  preparing: 'En préparation', ready: 'Prête, cherche un livreur', assigned: 'Livreur en route vers le vendeur', picked_up: 'En cours de livraison',
};
