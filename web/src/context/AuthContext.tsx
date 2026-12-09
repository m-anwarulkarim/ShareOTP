import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { ApiError, getJson, postJson, type User } from '@/api';

interface AuthContextValue {
	user: User | null;
	isChecking: boolean;
	setUser: (user: User | null) => void;
	logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function consumeReturnTo(): boolean {
	const returnTo = new URLSearchParams(window.location.search).get('returnTo');
	if (returnTo?.startsWith('/oauth/authorize?')) {
		window.location.replace(returnTo);
		return true;
	}
	return false;
}

export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
	const [user, setUser] = useState<User | null>(null);
	const [isChecking, setIsChecking] = useState(true);

	useEffect(() => {
		getJson<{ user: User }>('/api/auth/me')
			.then((payload) => {
				if (consumeReturnTo()) return;
				setUser(payload.user);
			})
			.catch((error: unknown) => {
				if (!(error instanceof ApiError && error.status === 401)) {
					toast.error('Unable to reach the server');
				}
			})
			.finally(() => setIsChecking(false));
	}, []);

	const logout = (): void => {
		postJson('/api/auth/logout')
			.catch(() => {})
			.finally(() => {
				setUser(null);
			});
	};

	return (
		<AuthContext.Provider value={{ user, isChecking, setUser, logout }}>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth(): AuthContextValue {
	const ctx = useContext(AuthContext);
	if (!ctx) {
		throw new Error('useAuth must be used inside AuthProvider');
	}
	return ctx;
}
