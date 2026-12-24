import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// L'écran de bienvenue n'est montré qu'une fois.
const KEY = 'lasape_seen';
export const hasSeenIntro = async () => !!(Platform.OS === 'web' ? localStorage.getItem(KEY) : await SecureStore.getItemAsync(KEY));
export const markIntroSeen = async () => (Platform.OS === 'web' ? localStorage.setItem(KEY, '1') : SecureStore.setItemAsync(KEY, '1'));
