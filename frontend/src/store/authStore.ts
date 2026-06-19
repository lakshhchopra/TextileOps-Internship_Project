import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  plantId: string | null;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  setSession: (token: string, user: AuthUser) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setSession: (token, user) => set({ token, user }),
      logout: () => set({ token: null, user: null }),
    }),
    { name: 'textileops-auth' },
  ),
);

const ROLE_RANK: Record<string, number> = { SUPER_ADMIN: 0, ADMIN: 1, ANALYST: 2, MANAGER: 2, OPERATOR: 3, VIEWER: 4 };
export function hasAtLeastRole(role: string | undefined, minimum: string): boolean {
  if (!role) return false;
  return (ROLE_RANK[role] ?? 99) <= (ROLE_RANK[minimum] ?? 0);
}
