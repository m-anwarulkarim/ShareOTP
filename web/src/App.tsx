import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { ApiError, getJson, postJson, type User } from '@/api';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { LoginPage } from '@/pages/LoginPage';
import { InboxPage } from '@/pages/InboxPage';
import { KeysPage } from '@/pages/KeysPage';
import { UnprocessedPage } from '@/pages/UnprocessedPage';
import { TutorialsListPage } from '@/pages/tutorials/TutorialsListPage';
import { TutorialCreatePage } from '@/pages/tutorials/TutorialCreatePage';
import { TutorialEditPage } from '@/pages/tutorials/TutorialEditPage';
import { HelpViewPage } from '@/pages/help/HelpViewPage';
import { HelpEditPage } from '@/pages/help/HelpEditPage';
import { UsersPage } from '@/pages/admin/UsersPage';
import { GrantsPage } from '@/pages/admin/GrantsPage';
import { useTheme } from '@/lib/theme';

function consumeReturnTo(): boolean {
	const returnTo = new URLSearchParams(window.location.search).get('returnTo');
	if (returnTo?.startsWith('/oauth/authorize?')) {
		window.location.replace(returnTo);
		return true;
	}
	return false;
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

	if (!user) {
		return (
			<>
				<Toaster theme={theme} position="bottom-right" closeButton />
				<LoginPage
					theme={theme}
					onToggleTheme={toggleTheme}
					onLogin={(loggedInUser) => {
						if (consumeReturnTo()) return;
						setUser(loggedInUser);
					}}
				/>
			</>
		);
	}

	return (
		<BrowserRouter>
			<Toaster theme={theme} position="bottom-right" closeButton />
			<Routes>
				<Route
					element={
						<AppLayout
							user={user}
							theme={theme}
							onToggleTheme={toggleTheme}
							onLogout={logout}
						/>
					}
				>
					<Route path="/" element={<Navigate to="/inbox" replace />} />
					<Route path="/inbox" element={<InboxPage user={user} />} />

					{/* Tutorials */}
					<Route path="/tutorials" element={<TutorialsListPage user={user} />} />
					<Route
						path="/tutorials/new"
						element={
							<ProtectedRoute user={user} requireAdmin>
								<TutorialCreatePage />
							</ProtectedRoute>
						}
					/>
					<Route
						path="/tutorials/:id/edit"
						element={
							<ProtectedRoute user={user} requireAdmin>
								<TutorialEditPage />
							</ProtectedRoute>
						}
					/>

					{/* Help Center */}
					<Route path="/help" element={<HelpViewPage user={user} />} />
					<Route
						path="/help/edit"
						element={
							<ProtectedRoute user={user} requireAdmin>
								<HelpEditPage />
							</ProtectedRoute>
						}
					/>

					{/* Admin */}
					<Route
						path="/admin/unprocessed"
						element={
							<ProtectedRoute user={user} requireAdmin>
								<UnprocessedPage />
							</ProtectedRoute>
						}
					/>
					<Route
						path="/admin/users"
						element={
							<ProtectedRoute user={user} requireAdmin>
								<UsersPage currentUser={user} />
							</ProtectedRoute>
						}
					/>
					<Route
						path="/admin/grants"
						element={
							<ProtectedRoute user={user} requireAdmin>
								<GrantsPage />
							</ProtectedRoute>
						}
					/>

					{/* API Keys */}
					<Route
						path="/keys"
						element={
							<ProtectedRoute user={user} requireApiKeys>
								<KeysPage />
							</ProtectedRoute>
						}
					/>

					<Route path="*" element={<Navigate to="/inbox" replace />} />
				</Route>
			</Routes>
		</BrowserRouter>
	);
}

export default App;
