import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { Platform, StyleSheet, useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as SystemUI from 'expo-system-ui';
import { useFonts } from 'expo-font';
import { Fraunces_800ExtraBold } from '@expo-google-fonts/fraunces/800ExtraBold';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';
import { Poppins_400Regular } from '@expo-google-fonts/poppins/400Regular';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';

// Jour : « Wax Brazza ». Nuit : « Sapeur Chic ». Même mise en page, couleurs et titres différents.
const day = {
  bg: '#fff8ee', card: '#ffffff', soft: '#fbefe0', primary: '#2a1a12', muted: '#8d7b6e', border: '#f0e3d3',
  accent: '#e8552d', onAccent: '#ffffff', accentSoft: '#fde6dc', second: '#0f6b52', onSecond: '#ffffff', secondSoft: '#e2f1ea',
  yellow: '#ffc53d', danger: '#d93a2b', success: '#0f6b52', hero: '#e8552d', heroInk: '#ffffff', heroButton: '#2a1a12', heroButtonInk: '#ffffff', logo: '#0f6b52',
};
const night: typeof day = {
  bg: '#0e1512', card: '#18211d', soft: '#202b26', primary: '#f3ecdd', muted: '#93a098', border: '#28342f',
  accent: '#d8b36a', onAccent: '#10160f', accentSoft: '#2b2a1c', second: '#d8b36a', onSecond: '#10160f', secondSoft: '#202b26',
  yellow: '#d8b36a', danger: '#e5705f', success: '#7fc4a3', hero: '#3a1118', heroInk: '#f3ecdd', heroButton: '#d8b36a', heroButtonInk: '#10160f', logo: '#d8b36a',
};

export type Colors = typeof day;
export const fonts = { regular: 'Poppins_400Regular', semi: 'Poppins_600SemiBold', bold: 'Poppins_700Bold' };

function makeStyles(colors: Colors, head: string) {
  const shadow = { boxShadow: colors === day ? '0px 8px 22px rgba(122,70,32,0.10)' : '0px 0px 0px rgba(0,0,0,0)' };
  return StyleSheet.create({
    shadow,
    screen: { padding: 18, gap: 12, width: '100%', maxWidth: 720, alignSelf: 'center' },
    footer: { backgroundColor: colors.bg, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 16 },
    footerInner: { width: '100%', maxWidth: 684, alignSelf: 'center', gap: 10 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24, backgroundColor: colors.bg },
    emptyIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
    h1: { fontFamily: head, fontSize: 26, lineHeight: 33, color: colors.primary },
    h2: { fontFamily: head, fontSize: 19, lineHeight: 25, color: colors.primary },
    price: { fontFamily: head, fontSize: 17, color: colors.accent },
    old: { fontSize: 12, color: colors.muted, textDecorationLine: 'line-through' },
    link: { color: colors.accent, fontWeight: '600' },
    muted: { color: colors.muted },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
    between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
    card: { backgroundColor: colors.card, borderRadius: 20, padding: 15, gap: 8, ...shadow },
    button: { flexDirection: 'row', justifyContent: 'center', gap: 8, borderRadius: 30, paddingVertical: 15, paddingHorizontal: 20, alignItems: 'center' },
    buttonText: { fontWeight: '600', fontSize: 15 },
    round: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', ...shadow },
    iconButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
    inputBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: 14 },
    input: { flex: 1, minWidth: 0, paddingVertical: 12, fontSize: 14, fontFamily: fonts.regular, color: colors.primary },
    chip: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, borderRadius: 14, paddingVertical: 9, paddingHorizontal: 15 },
    chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
    badge: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 12, paddingVertical: 3, paddingHorizontal: 10 },
    photoEmpty: { backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
    count: { position: 'absolute', top: -2, right: -4, minWidth: 18, textAlign: 'center', fontSize: 10, fontWeight: '700', color: colors.onAccent, backgroundColor: colors.accent, borderRadius: 9, overflow: 'hidden', paddingHorizontal: 4 },
  });
}

const HEAD = { day: 'Fraunces_800ExtraBold', night: 'PlayfairDisplay_700Bold' };
const styles = { day: makeStyles(day, HEAD.day), night: makeStyles(night, HEAD.night) };

export type Mode = 'auto' | 'day' | 'night';
type Theme = { dark: boolean; colors: Colors; s: (typeof styles)['day']; head: string; mode: Mode; setMode: (m: Mode) => void };
const Ctx = createContext<Theme>(null!);
export const useTheme = () => useContext(Ctx);

const KEY = 'lasape_theme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setState] = useState<Mode>('auto');
  const [loaded, error] = useFonts({ Fraunces_800ExtraBold, PlayfairDisplay_700Bold, Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold });

  useEffect(() => {
    void (async () => {
      const saved = Platform.OS === 'web' ? localStorage.getItem(KEY) : await SecureStore.getItemAsync(KEY);
      if (saved === 'day' || saved === 'night') setState(saved);
    })();
  }, []);

  const setMode = (m: Mode) => {
    setState(m);
    if (Platform.OS === 'web') localStorage.setItem(KEY, m);
    else void SecureStore.setItemAsync(KEY, m);
  };

  const dark = mode === 'night' || (mode === 'auto' && system === 'dark');
  const colors = dark ? night : day;
  useEffect(() => void SystemUI.setBackgroundColorAsync(colors.bg), [colors]);

  if (!loaded && !error) return null;
  return (
    <Ctx.Provider value={{ dark, colors, s: dark ? styles.night : styles.day, head: dark ? HEAD.night : HEAD.day, mode, setMode }}>
      {children}
    </Ctx.Provider>
  );
}
