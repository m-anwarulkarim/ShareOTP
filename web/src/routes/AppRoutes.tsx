import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { CustomerLayout } from '@/components/layout/CustomerLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { consumeReturnTo, useAuth } from '@/context/AuthContext';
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

function RootRoute(): JSX.Element {
	const { user } = useAuth();
	const returnTo = new URLSearchParams(window.location.search).get('returnTo');
	if (!user && returnTo?.startsWith('/oauth/authorize?')) {
		return <Navigate to={`/login${window.location.search}`} replace />;
	}
	return <LandingPage />;
}

function LoginRoute(): JSX.Element {
	const { user, setUser } = useAuth();
	const navigate = useNavigate();

	if (user) {
		return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
	}

	return (
		<LoginPage
			onLogin={(loggedInUser) => {
				if (consumeReturnTo()) return;
				setUser(loggedInUser);
				navigate(loggedInUser.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
			}}
		/>
	);
}

export function AppRoutes(): JSX.Element {
	const { user, isChecking } = useAuth();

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
		<Routes>
			{/* Public Routes */}
			<Route path="/" element={<RootRoute />} />
			<Route path="/login" element={<LoginRoute />} />

			{/* Customer Portal (/dashboard/*) */}
			<Route
				path="/dashboard"
				element={
					<ProtectedRoute user={user} allowedRole="user">
						<CustomerLayout />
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

			{/* Admin Panel (/admin/*) */}
			<Route
				path="/admin"
				element={
					<ProtectedRoute user={user} allowedRole="admin">
						<AdminLayout />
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

			{/* Legacy & Fallback Redirects */}
			<Route
				path="/inbox"
				element={<Navigate to={user ? (user.role === 'admin' ? '/admin/inbox' : '/dashboard/inbox') : '/login'} replace />}
			/>
			<Route path="*" element={<Navigate to="/" replace />} />
		</Routes>
	);
}
