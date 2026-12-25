import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { api, tokenStore } from './api';
import type { CartItem, Product, User } from './types';

type Config = { currency: string; deliveryFee: number; momoMode: 'mock' | 'mtn' };
type Session = {
  user: User | null;
  ready: boolean;
  config: Config;
  signIn: (path: '/auth/login' | '/auth/register', body: object) => Promise<void>;
  signOut: () => Promise<void>;
  reload: () => Promise<void>;
  cartCount: number;
  setCart: (items: CartItem[]) => void;
  favorites: number[];
  unread: number;
  setUnread: (n: number) => void;
  toggleFavorite: (id: number) => Promise<void>;
};

const Ctx = createContext<Session>(null!);
export const useSession = () => useContext(Ctx);

// Les administrateurs ont leur propre application (dossier admin/).
const isAppUser = (u: User) => ['buyer', 'seller', 'courier'].includes(u.role);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [config, setConfig] = useState<Config>({ currency: 'XAF', deliveryFee: 0, momoMode: 'mock' });

  const [cartCount, setCartCount] = useState(0);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [unread, setUnread] = useState(0);
  const setCart = (items: CartItem[]) => setCartCount(items.reduce((t, i) => t + i.quantity, 0));

  useEffect(() => {
    setCartCount(0);
    setFavorites([]);
    setUnread(0);
    if (!user) return;
    const poll = () => api<{ read: boolean }[]>('/notifications').then((n) => setUnread(n.filter((x) => !x.read).length)).catch(() => {});
    poll();
    const timer = setInterval(poll, 30_000);
    if (user.role === 'buyer') {
      api<CartItem[]>('/cart').then(setCart).catch(() => {});
      api<Product[]>('/favorites').then((list) => setFavorites(list.map((p) => p.id))).catch(() => {});
    }
    return () => clearInterval(timer);
  }, [user?.id]);

  const toggleFavorite = async (id: number) => {
    const on = favorites.includes(id);
    await api(`/favorites/${id}`, on ? 'DELETE' : 'PUT');
    setFavorites((list) => (on ? list.filter((x) => x !== id) : [...list, id]));
  };

  const reload = async () => {
    if (!(await tokenStore.get())) return setUser(null);
    try {
      const me = await api<User>('/me');
      if (!isAppUser(me)) await tokenStore.set(null);
      setUser(isAppUser(me) ? me : null);
    } catch (e) {
      // On ne déconnecte que si le serveur refuse le jeton, pas sur une coupure réseau.
      if ((e as Error).message === 'Connexion requise') {
        await tokenStore.set(null);
        setUser(null);
      }
    }
  };

  useEffect(() => {
    api<Config>('/config').then(setConfig).catch(() => {});
    reload().finally(() => setReady(true));
  }, []);

  const signIn: Session['signIn'] = async (path, body) => {
    const res = await api<{ token: string; user: User }>(path, 'POST', body);
    if (!isAppUser(res.user)) throw new Error('Ce compte s’utilise dans l’application d’administration.');
    await tokenStore.set(res.token);
    setUser(res.user);
  };
  const signOut = async () => {
    await tokenStore.set(null);
    setUser(null);
  };

  return <Ctx.Provider value={{ user, ready, config, signIn, signOut, reload, cartCount, setCart, favorites, toggleFavorite, unread, setUnread }}>{children}</Ctx.Provider>;
}

export const money = (n: number, currency: string) =>
  `${n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ${currency === 'XAF' || currency === 'XOF' ? 'F' : currency}`;
