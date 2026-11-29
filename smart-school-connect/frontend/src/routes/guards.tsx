import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAppSelector } from '../app/hooks';
import { AppLoading } from '../components/ui/AppLoading';
import type { Role } from '../types';

export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { user, status } = useAppSelector((s) => s.auth);
  const loc = useLocation();
  if (status === 'loading') return <AppLoading label="Checking your session" />;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (user.role !== role) return <Navigate to="/unauthorized" replace />;
  return <>{children}</>;
}

export function PublicOnly({ children }: { children: ReactNode }) {
  const { user, status } = useAppSelector((s) => s.auth);
  if (status === 'loading') return <AppLoading />;
  if (user) return <Navigate to={`/${user.role}/dashboard`} replace />;
  return <>{children}</>;
}

export function HomeRedirect() {
  const { user, status } = useAppSelector((s) => s.auth);
  if (status === 'loading') return <AppLoading />;
  return <Navigate to={user ? `/${user.role}/dashboard` : '/login'} replace />;
}
