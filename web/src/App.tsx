import { useEffect, useState } from 'react';
import { LogOut, Moon, ShieldCheck, Sun } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { ApiError, getJson, postJson, type User } from '@/api';
import { Button } from '@/components/ui/button';
import { LoginPage } from '@/pages/LoginPage';
import { InboxPage } from '@/pages/InboxPage';
import { KeysPage } from '@/pages/KeysPage';
import { AdminPage } from '@/pages/AdminPage';
import { UnprocessedPage } from '@/pages/UnprocessedPage';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

type View = 'inbox' | 'unprocessed' | 'keys' | 'admin';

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
	const [view, setView] = useState<View>('inbox');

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
				setView('inbox');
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

	const canUseApiKeys = user.role === 'admin' || Boolean(user.allowApiKeys);

	const navItems: { view: View; label: string }[] = [
		{ view: 'inbox', label: 'Inbox' },
		...(user.role === 'admin' ? [{ view: 'unprocessed' as View, label: 'Unprocessed' }] : []),
		...(canUseApiKeys ? [{ view: 'keys' as View, label: 'API Keys' }] : []),
		...(user.role === 'admin' ? [{ view: 'admin' as View, label: 'Users & Access' }] : []),
	];

	return (
		<div className="min-h-screen bg-background text-foreground">
			<Toaster theme={theme} position="bottom-right" closeButton />
			<div className="pointer-events-none fixed inset-0 bg-[radial-gradient(1100px_480px_at_12%_0%,hsl(var(--primary)/0.08),transparent)]" />
			<main className="relative mx-auto w-full max-w-[1300px] px-4 pb-8 pt-6 lg:px-8">
				<header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/80 bg-card px-5 py-4 shadow-sm">
					<div className="flex items-center gap-3">
						<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
							<ShieldCheck className="h-5 w-5" />
						</div>
						<div>
							<div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
								Private Mail Console
							</div>
							<h1 className="font-sans text-xl font-bold text-foreground sm:text-2xl">ShareOTP</h1>
						</div>
					</div>

					<div className="flex items-center gap-2.5">
						<div className="mr-1 text-right">
							<div className="text-sm font-semibold text-foreground">{user.username}</div>
							<div className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">{user.role}</div>
						</div>
						<Button
							variant="outline"
							size="icon"
							onClick={toggleTheme}
							title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
						>
							{theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
						</Button>
						<Button variant="outline" size="icon" onClick={logout} title="Sign out">
							<LogOut className="h-4 w-4" />
						</Button>
					</div>
				</header>

				<nav className="mb-6 inline-flex h-10 max-w-full items-center justify-start gap-1 overflow-x-auto rounded-full border border-border/80 bg-card p-1 text-muted-foreground shadow-sm">
					{navItems.map((item) => (
						<button
							key={item.view}
							type="button"
							onClick={() => setView(item.view)}
							className={cn(
								'inline-flex items-center justify-center whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
								view === item.view
									? 'bg-primary text-primary-foreground shadow-sm'
									: 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
							)}
						>
							{item.label}
						</button>
					))}
				</nav>

				{view === 'inbox' ? <InboxPage user={user} /> : null}
				{view === 'unprocessed' && user.role === 'admin' ? <UnprocessedPage /> : null}
				{view === 'keys' && canUseApiKeys ? <KeysPage /> : null}
				{view === 'admin' && user.role === 'admin' ? <AdminPage currentUser={user} /> : null}
			</main>
		</div>
	);
}

export default App;
