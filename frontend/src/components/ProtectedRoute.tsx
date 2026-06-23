import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore, hasAtLeastRole } from '@/store/authStore';

export function ProtectedRoute({ minimumRole }: { minimumRole?: string }) {
  const { token, user } = useAuthStore();
  if (!token) return <Navigate to="/login" replace />;
  if (minimumRole && !hasAtLeastRole(user?.role, minimumRole)) return <Navigate to="/" replace />;
  return <Outlet />;
}
