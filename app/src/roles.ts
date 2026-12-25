import type { Role, User } from './types';

// Un visiteur sans compte navigue comme un client.
export const roleOf = (user: User | null): Role => user?.role ?? 'buyer';
