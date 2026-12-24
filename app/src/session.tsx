import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { api, tokenStore } from './api';
import type { User } from './types';

type Config = { currency: string; deliveryFee: number; momoMode: 'mock' | 'mtn' };
type Session = {
  user: User | null;
  ready: boolean;
  config: Config;
  signIn: (path: '/auth/login' | '/auth/register', body: object) => Promise<void>;
  signOut: () => Promise<void>;
  reload: () => Promise<void>;
};

const Ctx = createContext<Session>(null!);
export const useSession = () => useContext(Ctx);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [config, setConfig] = useState<Config>({ currency: 'XAF', deliveryFee: 0, momoMode: 'mock' });

  const reload = async () => {
    if (!(await tokenStore.get())) return setUser(null);
    try {
      setUser(await api<User>('/me'));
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
    await tokenStore.set(res.token);
    setUser(res.user);
  };
  const signOut = async () => {
    await tokenStore.set(null);
    setUser(null);
  };

  return <Ctx.Provider value={{ user, ready, config, signIn, signOut, reload }}>{children}</Ctx.Provider>;
}

export const money = (n: number, currency: string) =>
  `${n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ${currency === 'XAF' || currency === 'XOF' ? 'FCFA' : currency}`;
