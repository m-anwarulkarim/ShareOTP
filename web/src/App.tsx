import { useEffect, useState } from 'react';
import {
	Inbox,
	KeyRound,
	LogOut,
	Menu,
	Moon,
	PanelLeftClose,
	PanelLeftOpen,
	ShieldCheck,
	Sun,
	TriangleAlert,
	Users,
	X,
	type LucideIcon,
} from 'lucide-react';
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

interface NavItem {
	view: View;
	label: string;
	description: string;
	icon: LucideIcon;
	badge?: string;
}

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
	const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
				setMobileMenuOpen(false);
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

	const navItems: NavItem[] = [
		{ view: 'inbox', label: 'Inbox', description: 'Verification codes & incoming mail', icon: Inbox },
		...(user.role === 'admin'
			? [
					{
						view: 'unprocessed' as View,
						label: 'Unprocessed',
						description: 'Filtered or skipped emails',
						icon: TriangleAlert,
					},
					{
						view: 'admin' as View,
						label: 'Users & Access',
						description: 'Manage customers, grants & delivery rules',
						icon: Users,
						badge: 'Admin',
					},
				]
			: []),
		...(canUseApiKeys
			? [
					{
						view: 'keys' as View,
						label: 'API Keys',
						description: 'MCP & programmatic access keys',
						icon: KeyRound,
					},
				]
			: []),
	];

	const activeNav = navItems.find((item) => item.view === view) ?? navItems[0];

	const selectView = (nextView: View): void => {
		setView(nextView);
		setMobileMenuOpen(false);
	};

	const renderSidebarContent = (collapsed: boolean): JSX.Element => (
		<div className="flex h-full flex-col">
			{/* Brand Header */}
			<div
				className={cn(
					'flex h-16 items-center border-b border-border/80 px-4',
					collapsed ? 'justify-center' : 'justify-between',
				)}
			>
				<div className="flex min-w-0 items-center gap-2.5">
					<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-primary/40 bg-primary/10 text-primary">
						<ShieldCheck className="h-4 w-4" />
					</div>
					{!collapsed ? (
						<div className="min-w-0">
							<div className="flex items-center gap-1.5">
								<span className="truncate text-base font-bold text-foreground">ShareOTP</span>
								<span className="rounded-md border border-primary/20 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-primary">
									{user.role === 'admin' ? 'Admin' : 'User'}
								</span>
							</div>
							<div className="truncate text-[11px] text-muted-foreground">{window.location.host}</div>
						</div>
					) : null}
				</div>

				{!collapsed ? (
					<Button
						variant="ghost"
						size="icon"
						className="hidden h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground lg:inline-flex"
						onClick={() => setSidebarCollapsed(true)}
						title="Collapse sidebar"
					>
						<PanelLeftClose className="h-4 w-4" />
					</Button>
				) : null}
			</div>

			{/* Expand button when collapsed on desktop */}
			{collapsed ? (
				<div className="hidden justify-center border-b border-border/60 py-2 lg:flex">
					<Button
						variant="ghost"
						size="icon"
						className="h-8 w-8 text-muted-foreground hover:text-foreground"
						onClick={() => setSidebarCollapsed(false)}
						title="Expand sidebar"
					>
						<PanelLeftOpen className="h-4 w-4" />
					</Button>
				</div>
			) : null}

			{/* Navigation Items */}
			<nav className="flex-1 space-y-1.5 overflow-y-auto p-3">
				{navItems.map((item) => {
					const Icon = item.icon;
					const active = view === item.view;
					return (
						<button
							key={item.view}
							type="button"
							onClick={() => selectView(item.view)}
							title={collapsed ? item.label : undefined}
							className={cn(
								'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
								collapsed ? 'justify-center px-2' : 'justify-between',
								active
									? 'bg-primary text-primary-foreground shadow-sm'
									: 'text-foreground/80 hover:bg-accent hover:text-accent-foreground',
							)}
						>
							<span className="flex min-w-0 items-center gap-3">
								<Icon className="h-4 w-4 shrink-0" />
								{!collapsed ? <span className="truncate">{item.label}</span> : null}
							</span>
							{!collapsed && item.badge ? (
								<span
									className={cn(
										'rounded-full px-2 py-0.5 text-[10px] font-semibold',
										active ? 'bg-white/20 text-primary-foreground' : 'bg-secondary text-secondary-foreground',
									)}
								>
									{item.badge}
								</span>
							) : null}
						</button>
					);
				})}
			</nav>

			{/* Sidebar Footer */}
			<div className="border-t border-border/80 p-3">
				{!collapsed ? (
					<div className="mb-3 rounded-xl border border-border/80 bg-muted/50 px-3 py-2">
						<div className="truncate text-xs font-semibold text-foreground">{user.username}</div>
						<div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{user.role} account</div>
					</div>
				) : null}

				<div className={cn('grid gap-2', collapsed ? 'grid-cols-1' : 'grid-cols-2')}>
					<button
						type="button"
						onClick={toggleTheme}
						title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
						className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
					>
						{theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
						{!collapsed ? <span>{theme === 'dark' ? 'Light' : 'Dark'}</span> : null}
					</button>
					<button
						type="button"
						onClick={logout}
						title="Sign out"
						className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-red-500/20 bg-red-500/10 px-2.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-500/15 dark:text-red-300"
					>
						<LogOut className="h-3.5 w-3.5" />
						{!collapsed ? <span>Logout</span> : null}
					</button>
				</div>
			</div>
		</div>
	);

	return (
		<div className="flex min-h-screen bg-background text-foreground">
			<Toaster theme={theme} position="bottom-right" closeButton />

			{/* Desktop Sidebar */}
			<aside
				className={cn(
					'sticky top-0 hidden h-screen shrink-0 border-r border-border/80 bg-card transition-[width] duration-200 lg:block',
					sidebarCollapsed ? 'w-[72px]' : 'w-64',
				)}
			>
				{renderSidebarContent(sidebarCollapsed)}
			</aside>

			{/* Mobile Drawer Backdrop + Sidebar */}
			{mobileMenuOpen ? (
				<div className="fixed inset-0 z-50 flex lg:hidden">
					<div className="fixed inset-0 bg-black/40 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
					<aside className="relative z-10 flex h-full w-64 flex-col border-r border-border bg-card shadow-xl">
						<Button
							variant="ghost"
							size="icon"
							className="absolute right-2 top-3.5 h-8 w-8 text-muted-foreground"
							onClick={() => setMobileMenuOpen(false)}
							title="Close menu"
						>
							<X className="h-4 w-4" />
						</Button>
						{renderSidebarContent(false)}
					</aside>
				</div>
			) : null}

			{/* Main Content Area */}
			<div className="flex min-w-0 flex-1 flex-col">
				<header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border/80 bg-card/90 px-4 backdrop-blur lg:px-6">
					<div className="flex min-w-0 items-center gap-3">
						<Button
							variant="outline"
							size="icon"
							className="h-9 w-9 shrink-0 lg:hidden"
							onClick={() => setMobileMenuOpen(true)}
							title="Open menu"
						>
							<Menu className="h-4 w-4" />
						</Button>
						<div className="min-w-0">
							<h1 className="truncate text-lg font-bold text-foreground">{activeNav.label}</h1>
							<p className="hidden truncate text-xs text-muted-foreground sm:block">{activeNav.description}</p>
						</div>
					</div>

					<div className="flex items-center gap-2">
						<Button
							variant="outline"
							size="icon"
							className="h-9 w-9"
							onClick={toggleTheme}
							title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
						>
							{theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
						</Button>
					</div>
				</header>

				<main className="mx-auto w-full max-w-[1360px] flex-1 p-4 lg:p-6">
					{view === 'inbox' ? <InboxPage user={user} /> : null}
					{view === 'unprocessed' && user.role === 'admin' ? <UnprocessedPage /> : null}
					{view === 'keys' && canUseApiKeys ? <KeysPage /> : null}
					{view === 'admin' && user.role === 'admin' ? <AdminPage currentUser={user} /> : null}
				</main>
			</div>
		</div>
	);
}

export default App;
