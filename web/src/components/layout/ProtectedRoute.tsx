import { Navigate } from 'react-router-dom';
import type { User } from '@/api';

interface ProtectedRouteProps {
	user: User | null;
	allowedRole?: 'admin' | 'user';
	requireApiKeys?: boolean;
	children: JSX.Element;
}

export function ProtectedRoute({
	user,
	allowedRole,
	requireApiKeys,
	children,
}: ProtectedRouteProps): JSX.Element {
	if (!user) {
		return <Navigate to="/login" replace />;
	}
	if (allowedRole && user.role !== allowedRole) {
		return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
	}
	if (requireApiKeys && user.role !== 'admin' && !user.allowApiKeys) {
		return <Navigate to="/dashboard" replace />;
	}
	return children;
}
