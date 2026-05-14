// Role hierarchy, highest privilege first. A user may perform any action
// permitted to roles at or below their own rank.
export const ROLES = ['SUPER_ADMIN', 'ADMIN', 'ANALYST', 'MANAGER', 'OPERATOR', 'VIEWER'] as const;
export type Role = (typeof ROLES)[number];

const RANK: Record<Role, number> = {
  SUPER_ADMIN: 0,
  ADMIN: 1,
  ANALYST: 2,
  MANAGER: 2,
  OPERATOR: 3,
  VIEWER: 4,
};

export function hasAtLeastRole(userRole: string, minimumRole: Role): boolean {
  const userRank = RANK[userRole as Role] ?? 99;
  return userRank <= RANK[minimumRole];
}

export function isAdmin(role: string): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN';
}
