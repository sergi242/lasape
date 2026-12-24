import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

// En développement, l'API tourne sur la même machine que le serveur Expo :
// un vrai téléphone la trouve donc sans configuration.
const devHost = Platform.OS === 'web' ? undefined : Constants.expoConfig?.hostUri?.split(':')[0];
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? `http://${devHost ?? 'localhost'}:3000`;

const KEY = 'lasape_token';
export const tokenStore = {
  get: async () => (Platform.OS === 'web' ? localStorage.getItem(KEY) : SecureStore.getItemAsync(KEY)),
  set: async (value: string | null) => {
    if (Platform.OS === 'web') value ? localStorage.setItem(KEY, value) : localStorage.removeItem(KEY);
    else if (value) await SecureStore.setItemAsync(KEY, value);
    else await SecureStore.deleteItemAsync(KEY);
  },
};

export async function api<T = any>(path: string, method = 'GET', body?: object | FormData): Promise<T> {
  const token = await tokenStore.get();
  const form = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body && !form ? { 'Content-Type': 'application/json' } : {}),
      },
      body: form ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Serveur injoignable');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? `Erreur ${res.status}`);
  return data as T;
}
