import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { UserRole } from '../types/index.ts';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-light-surface flex items-center justify-center p-gutter-lg">
        <div className="w-full max-w-4xl">
          <div className="h-8 w-52 animate-pulse rounded-DEFAULT bg-light-surface-container-high mb-6" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            <div className="h-32 animate-pulse rounded-md bg-light-surface-container" />
            <div className="h-32 animate-pulse rounded-md bg-light-surface-container" />
            <div className="h-32 animate-pulse rounded-md bg-light-surface-container" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen bg-light-surface flex items-center justify-center px-gutter-md">
        <div className="w-full max-w-lg rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl text-center shadow-sm">
          <div className="mx-auto mb-gutter-md w-12 h-12 rounded-DEFAULT bg-light-error-container text-light-on-error-container flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-headline text-headline-lg text-light-primary">Access Restricted</h1>
          <p className="mt-gutter-sm font-body text-body-md text-light-on-surface-variant">
            Your current role (<span className="font-label capitalize">{user.role}</span>) does not
            have permission to open this workspace.
          </p>
          <div className="mt-gutter-lg flex justify-center gap-gutter-sm">
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors"
            >
              Return to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
