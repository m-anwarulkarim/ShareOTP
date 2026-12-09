import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { ApiError, getJson, postJson, type User } from '@/api';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { CustomerLayout } from '@/components/layout/CustomerLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { InboxPage } from '@/pages/InboxPage';
import { KeysPage } from '@/pages/KeysPage';
import { UnprocessedPage } from '@/pages/UnprocessedPage';
import { CustomerDashboardPage } from '@/pages/customer/CustomerDashboardPage';
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { UsersPage } from '@/pages/admin/UsersPage';
import { GrantsPage } from '@/pages/admin/GrantsPage';
import { TutorialsListPage } from '@/pages/tutorials/TutorialsListPage';
import { TutorialCreatePage } from '@/pages/tutorials/TutorialCreatePage';
import { TutorialEditPage } from '@/pages/tutorials/TutorialEditPage';
import { HelpViewPage } from '@/pages/help/HelpViewPage';
import { HelpEditPage } from '@/pages/help/HelpEditPage';
import { useTheme, type Theme } from '@/lib/theme';

function consumeReturnTo(): boolean {
	const returnTo = new URLSearchParams(window.location.search).get('returnTo');
	if (returnTo?.startsWith('/oauth/authorize?')) {
		window.location.replace(returnTo);
		return true;
	}
	return false;
}

function LoginRoute({
	user,
	theme,
	onToggleTheme,
	onLogin,
}: {
	user: User | null;
	theme: Theme;
	onToggleTheme: () => void;
	onLogin: (u: User) => void;
}): JSX.Element {
	const navigate = useNavigate();

	if (user) {
		return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
	}

	return (
		<LoginPage
			theme={theme}
			onToggleTheme={onToggleTheme}
			onLogin={(loggedInUser) => {
				if (consumeReturnTo()) return;
				onLogin(loggedInUser);
				navigate(loggedInUser.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
			}}
		/>
	);
}

function RootRoute({
	user,
	theme,
	onToggleTheme,
}: {
	user: User | null;
	theme: Theme;
	onToggleTheme: () => void;
}): JSX.Element {
	const returnTo = new URLSearchParams(window.location.search).get('returnTo');
	if (!user && returnTo?.startsWith('/oauth/authorize?')) {
		return <Navigate to={`/login${window.location.search}`} replace />;
	}
	return <LandingPage user={user} theme={theme} onToggleTheme={onToggleTheme} />;
}

function App(): JSX.Element {
	const { theme, toggleTheme } = useTheme();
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

	if (isChecking) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-background text-foreground">
				<div className="flex items-center gap-2 text-sm text-muted-foreground">
					<ShieldCheck className="h-4 w-4 animate-pulse text-primary" />
					ShareOTP
				</div>
			</div>
		);
	}

	return (
		<BrowserRouter>
			<Toaster theme={theme} position="bottom-right" closeButton />
			<Routes>
				{/* Public Landing Page */}
				<Route path="/" element={<RootRoute user={user} theme={theme} onToggleTheme={toggleTheme} />} />

				{/* Auth */}
				<Route
					path="/login"
					element={
						<LoginRoute
							user={user}
							theme={theme}
							onToggleTheme={toggleTheme}
							onLogin={setUser}
						/>
					}
				/>

				{/* Customer Dashboard Area (/dashboard/*) */}
				<Route
					path="/dashboard"
					element={
						<ProtectedRoute user={user} allowedRole="user">
							<CustomerLayout
								user={user!}
								theme={theme}
								onToggleTheme={toggleTheme}
								onLogout={logout}
							/>
						</ProtectedRoute>
					}
				>
					<Route index element={<CustomerDashboardPage user={user!} />} />
					<Route path="inbox" element={<InboxPage user={user!} />} />
					<Route path="tutorials" element={<TutorialsListPage user={user!} />} />
					<Route path="help" element={<HelpViewPage user={user!} />} />
					<Route
						path="keys"
						element={
							<ProtectedRoute user={user} allowedRole="user" requireApiKeys>
								<KeysPage />
							</ProtectedRoute>
						}
					/>
				</Route>

				{/* Admin Panel Area (/admin/*) */}
				<Route
					path="/admin"
					element={
						<ProtectedRoute user={user} allowedRole="admin">
							<AdminLayout
								user={user!}
								theme={theme}
								onToggleTheme={toggleTheme}
								onLogout={logout}
							/>
						</ProtectedRoute>
					}
				>
					<Route index element={<AdminOverviewPage />} />
					<Route path="inbox" element={<InboxPage user={user!} />} />
					<Route path="unprocessed" element={<UnprocessedPage />} />
					<Route path="users" element={<UsersPage currentUser={user!} />} />
					<Route path="grants" element={<GrantsPage />} />
					<Route path="tutorials" element={<TutorialsListPage user={user!} />} />
					<Route path="tutorials/new" element={<TutorialCreatePage />} />
					<Route path="tutorials/:id/edit" element={<TutorialEditPage />} />
					<Route path="help" element={<HelpViewPage user={user!} />} />
					<Route path="help/edit" element={<HelpEditPage />} />
					<Route path="keys" element={<KeysPage />} />
				</Route>

				{/* Legacy shortcuts redirect to role home */}
				<Route
					path="/inbox"
					element={<Navigate to={user ? (user.role === 'admin' ? '/admin/inbox' : '/dashboard/inbox') : '/login'} replace />}
				/>
				<Route path="*" element={<Navigate to="/" replace />} />
			</Routes>
		</BrowserRouter>
	);
}

export default App;
