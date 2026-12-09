import { Navigate } from 'react-router-dom';
import type { User } from '@/api';

interface ProtectedRouteProps {
	user: User;
	requireAdmin?: boolean;
	requireApiKeys?: boolean;
	children: JSX.Element;
}

export function ProtectedRoute({
	user,
	requireAdmin,
	requireApiKeys,
	children,
}: ProtectedRouteProps): JSX.Element {
	if (requireAdmin && user.role !== 'admin') {
		return <Navigate to="/inbox" replace />;
	}
	if (requireApiKeys && user.role !== 'admin' && !user.allowApiKeys) {
		return <Navigate to="/inbox" replace />;
	}
	return children;
}
