import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
	ExternalLink,
	Headphones,
	Inbox,
	KeyRound,
	LayoutDashboard,
	LogOut,
	Menu,
	Moon,
	PanelLeftClose,
	PanelLeftOpen,
	PlayCircle,
	ShieldCheck,
	ShieldPlus,
	Sun,
	TriangleAlert,
	Users,
	type LucideIcon,
} from 'lucide-react';
import type { User } from '@/api';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import type { Theme } from '@/lib/theme';
import { cn } from '@/lib/utils';

interface NavItem {
	to: string;
	exact?: boolean;
	label: string;
	shortLabel: string;
	description: string;
	icon: LucideIcon;
	badge?: string;
}

interface AdminLayoutProps {
	user: User;
	theme: Theme;
	onToggleTheme: () => void;
	onLogout: () => void;
}

export function AdminLayout({ user, theme, onToggleTheme, onLogout }: AdminLayoutProps): JSX.Element {
	const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const location = useLocation();
	const navigate = useNavigate();

	const navItems: NavItem[] = [
		{
			to: '/admin',
			exact: true,
			label: 'Overview',
			shortLabel: 'Home',
			description: 'System overview & live statistics',
			icon: LayoutDashboard,
		},
		{
			to: '/admin/inbox',
			label: 'Mail Inspector',
			shortLabel: 'Inbox',
			description: 'All incoming OTPs, raw payloads & HTML preview',
			icon: Inbox,
		},
		{
			to: '/admin/unprocessed',
			label: 'Unprocessed',
			shortLabel: 'Filtered',
			description: 'Promotional or skipped emails',
			icon: TriangleAlert,
		},
		{
			to: '/admin/users',
			label: 'Users',
			shortLabel: 'Users',
			description: 'Create & manage customer accounts',
			icon: Users,
		},
		{
			to: '/admin/grants',
			label: 'Access Grants',
			shortLabel: 'Grants',
			description: 'Control OTP, link & message delivery per user',
			icon: ShieldPlus,
		},
		{
			to: '/admin/tutorials',
			label: 'Tutorials',
			shortLabel: 'Tutorials',
			description: 'Manage YouTube guides for customers',
			icon: PlayCircle,
		},
		{
			to: '/admin/help',
			label: 'Help Center',
			shortLabel: 'Help',
			description: 'Manage support phone, WhatsApp & message links',
			icon: Headphones,
		},
		{
			to: '/admin/keys',
			label: 'API Keys',
			shortLabel: 'API Keys',
			description: 'MCP & programmatic access keys',
			icon: KeyRound,
		},
	];

	const bottomTabs: NavItem[] = navItems.filter(
		(item) => item.to === '/admin' || item.to === '/admin/inbox' || item.to === '/admin/users',
	);

	const isPathActive = (item: NavItem): boolean =>
		item.exact
			? location.pathname === item.to
			: location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);

	const activeNav = navItems.find(isPathActive) ?? navItems[0];
	const userInitial = (user.username.trim()[0] ?? 'A').toUpperCase();

	const renderSidebarContent = (collapsed: boolean): JSX.Element => (
		<div className="flex h-full flex-col">
			{/* Brand Header */}
			<div
				className={cn(
					'flex h-16 items-center border-b border-border/80 px-4',
					collapsed ? 'justify-center' : 'justify-between',
				)}
			>
				<button
					type="button"
					onClick={() => {
						navigate('/admin');
						setMobileMenuOpen(false);
					}}
					className="flex min-w-0 items-center gap-2.5 text-left"
				>
					<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-primary/40 bg-primary/10 text-primary">
						<ShieldCheck className="h-4 w-4" />
					</div>
					{!collapsed ? (
						<div className="min-w-0">
							<div className="flex items-center gap-1.5">
								<span className="truncate text-base font-bold text-foreground">ShareOTP</span>
								<Badge variant="secondary" className="px-1.5 py-0 font-mono text-[10px] uppercase text-primary">
									Admin
								</Badge>
							</div>
							<div className="truncate text-[11px] text-muted-foreground">{window.location.host}</div>
						</div>
					) : null}
				</button>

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
			<nav className="flex-1 space-y-1 overflow-y-auto p-3">
				{navItems.map((item) => {
					const Icon = item.icon;
					return (
						<NavLink
							key={item.to}
							to={item.to}
							end={item.exact}
							onClick={() => setMobileMenuOpen(false)}
							title={collapsed ? item.label : undefined}
							className={({ isActive }) =>
								cn(
									'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
									collapsed ? 'justify-center px-2' : 'justify-between',
									isActive
										? 'bg-primary text-primary-foreground shadow-sm'
										: 'text-foreground/80 hover:bg-accent hover:text-accent-foreground',
								)
							}
						>
							<span className="flex min-w-0 items-center gap-3">
								<Icon className="h-4 w-4 shrink-0" />
								{!collapsed ? <span className="truncate">{item.label}</span> : null}
							</span>
						</NavLink>
					);
				})}
			</nav>

			<Separator />

			{/* Sidebar Footer */}
			<div className="space-y-2.5 p-3">
				{!collapsed ? (
					<>
						<Link
							to="/"
							className="flex items-center justify-between rounded-xl border border-border/80 bg-background px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
						>
							<span>View Landing Page</span>
							<ExternalLink className="h-3.5 w-3.5" />
						</Link>
						<div className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-muted/50 px-3 py-2">
							<Avatar className="h-8 w-8 border border-primary/30">
								<AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{userInitial}</AvatarFallback>
							</Avatar>
							<div className="min-w-0">
								<div className="truncate text-xs font-semibold text-foreground">{user.username}</div>
								<div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">admin</div>
							</div>
						</div>
					</>
				) : null}

				<div className={cn('grid gap-2', collapsed ? 'grid-cols-1' : 'grid-cols-2')}>
					<Button
						variant="outline"
						size="sm"
						onClick={onToggleTheme}
						title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
						className="h-9 gap-1.5 rounded-xl text-xs"
					>
						{theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
						{!collapsed ? <span>{theme === 'dark' ? 'Light' : 'Dark'}</span> : null}
					</Button>
					<Button
						variant="ghost"
						size="sm"
						onClick={() => {
							setMobileMenuOpen(false);
							onLogout();
						}}
						title="Sign out"
						className="h-9 gap-1.5 rounded-xl border border-red-500/20 bg-red-500/10 text-xs text-red-600 hover:bg-red-500/15 hover:text-red-700 dark:text-red-300"
					>
						<LogOut className="h-3.5 w-3.5" />
						{!collapsed ? <span>Logout</span> : null}
					</Button>
				</div>
			</div>
		</div>
	);

	return (
		<div className="flex min-h-screen bg-background text-foreground">
			{/* Desktop Sidebar */}
			<aside
				className={cn(
					'sticky top-0 hidden h-screen shrink-0 border-r border-border/80 bg-card transition-[width] duration-200 lg:block',
					sidebarCollapsed ? 'w-[72px]' : 'w-64',
				)}
			>
				{renderSidebarContent(sidebarCollapsed)}
			</aside>

			{/* Mobile Sheet Drawer */}
			<Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
				<SheetContent side="left" className="w-72 p-0">
					<SheetTitle className="sr-only">Admin Navigation Menu</SheetTitle>
					{renderSidebarContent(false)}
				</SheetContent>
			</Sheet>

			{/* Main Content Area */}
			<div className="flex min-w-0 flex-1 flex-col">
				{/* Mobile Top Header (<lg) */}
				<header className="sticky top-0 z-30 flex h-14 w-full items-center justify-between gap-2 border-b border-border/80 bg-card/95 px-3 backdrop-blur sm:px-4 lg:hidden">
					<button
						type="button"
						onClick={() => navigate('/admin')}
						className="flex shrink-0 items-center gap-2 rounded-lg py-0.5 text-left"
						title="Admin Overview"
					>
						<div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
							<ShieldCheck className="h-4 w-4" />
						</div>
						<span className="text-sm font-extrabold tracking-tight text-foreground">Admin</span>
					</button>

					<div className="flex shrink-0 items-center gap-1.5">
						<button
							type="button"
							onClick={() => navigate('/admin/grants')}
							title="Access Grants"
							className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm"
						>
							<ShieldPlus className="h-3.5 w-3.5" />
						</button>
						<button
							type="button"
							onClick={() => navigate('/admin/tutorials')}
							title="Tutorials"
							className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-accent"
						>
							<PlayCircle className="h-3.5 w-3.5" />
						</button>
						<button
							type="button"
							onClick={onToggleTheme}
							title="Toggle theme"
							className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-accent"
						>
							{theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
						</button>
						<button type="button" onClick={() => setMobileMenuOpen(true)} title={user.username} className="rounded-full">
							<Avatar className="h-8 w-8 border-2 border-primary/30">
								<AvatarFallback className="bg-secondary text-xs font-bold text-primary">{userInitial}</AvatarFallback>
							</Avatar>
						</button>
					</div>
				</header>

				{/* Desktop Top Header (lg+) */}
				<header className="sticky top-0 z-30 hidden h-16 items-center justify-between gap-4 border-b border-border/80 bg-card/90 px-6 backdrop-blur lg:flex">
					<div className="min-w-0">
						<h1 className="truncate text-lg font-bold text-foreground">{activeNav.label}</h1>
						<p className="truncate text-xs text-muted-foreground">{activeNav.description}</p>
					</div>

					<div className="flex items-center gap-2">
						<Button
							variant="outline"
							size="sm"
							className="h-9 gap-1.5 rounded-full px-3.5 text-xs"
							onClick={() => navigate('/admin/tutorials')}
						>
							<PlayCircle className="h-3.5 w-3.5 text-red-500" />
							Tutorials
						</Button>
						<Button
							size="sm"
							className="h-9 gap-1.5 rounded-full px-3.5 text-xs"
							onClick={() => navigate('/admin/grants')}
						>
							<ShieldPlus className="h-3.5 w-3.5" />
							Manage Grants
						</Button>
						<Button
							variant="outline"
							size="icon"
							className="h-9 w-9 rounded-full"
							onClick={onToggleTheme}
							title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
						>
							{theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
						</Button>
					</div>
				</header>

				<main className="mx-auto w-full max-w-[1360px] flex-1 px-3 py-4 pb-24 sm:px-4 lg:p-6 lg:pb-6">
					<div className="mb-4 lg:hidden">
						<div className="flex items-center gap-2">
							<h1 className="text-xl font-extrabold tracking-tight text-foreground">{activeNav.label}</h1>
							<Badge variant="secondary" className="font-mono text-[10px] uppercase text-primary">
								Admin
							</Badge>
						</div>
						<p className="mt-0.5 text-xs text-muted-foreground">{activeNav.description}</p>
					</div>

					<Outlet />
				</main>
			</div>

			{/* Mobile Bottom Navigation Bar (<lg) */}
			<nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.05)] backdrop-blur lg:hidden">
				<div className="grid h-16 grid-cols-4">
					{bottomTabs.map((item) => {
						const Icon = item.icon;
						const active = isPathActive(item) && !mobileMenuOpen;
						return (
							<button
								key={item.to}
								type="button"
								onClick={() => navigate(item.to)}
								className={cn(
									'relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
									active ? 'font-semibold text-primary' : 'text-muted-foreground hover:text-foreground',
								)}
							>
								{active ? <span className="absolute top-0 h-0.5 w-10 rounded-full bg-primary" /> : null}
								<Icon className="h-5 w-5" />
								<span className="truncate">{item.shortLabel}</span>
							</button>
						);
					})}

					<button
						type="button"
						onClick={() => setMobileMenuOpen(true)}
						className={cn(
							'relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
							mobileMenuOpen ? 'font-semibold text-primary' : 'text-muted-foreground hover:text-foreground',
						)}
					>
						{mobileMenuOpen ? <span className="absolute top-0 h-0.5 w-10 rounded-full bg-primary" /> : null}
						<Menu className="h-5 w-5" />
						<span>Menu</span>
					</button>
				</div>
			</nav>
		</div>
	);
}
