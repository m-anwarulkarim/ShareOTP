import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
	ExternalLink,
	Headphones,
	Home,
	Inbox,
	KeyRound,
	LogOut,
	Moon,
	PlayCircle,
	ShieldCheck,
	Sun,
	type LucideIcon,
} from 'lucide-react';
import type { User } from '@/api';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Theme } from '@/lib/theme';
import { cn } from '@/lib/utils';

interface NavItem {
	to: string;
	exact?: boolean;
	label: string;
	shortLabel: string;
	icon: LucideIcon;
}

interface CustomerLayoutProps {
	user: User;
	theme: Theme;
	onToggleTheme: () => void;
	onLogout: () => void;
}

export function CustomerLayout({ user, theme, onToggleTheme, onLogout }: CustomerLayoutProps): JSX.Element {
	const location = useLocation();
	const navigate = useNavigate();
	const canUseApiKeys = Boolean(user.allowApiKeys);
	const userInitial = (user.username.trim()[0] ?? 'C').toUpperCase();

	const navItems: NavItem[] = [
		{ to: '/dashboard', exact: true, label: 'Dashboard', shortLabel: 'Home', icon: Home },
		{ to: '/dashboard/inbox', label: 'Inbox', shortLabel: 'Inbox', icon: Inbox },
		{ to: '/dashboard/tutorials', label: 'Tutorials', shortLabel: 'Tutorials', icon: PlayCircle },
		{ to: '/dashboard/help', label: 'Help Center', shortLabel: 'Help', icon: Headphones },
		...(canUseApiKeys
			? [{ to: '/dashboard/keys', label: 'API Keys', shortLabel: 'API Keys', icon: KeyRound }]
			: []),
	];

	const isPathActive = (item: NavItem): boolean =>
		item.exact
			? location.pathname === item.to
			: location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);

	return (
		<div className="min-h-screen bg-background text-foreground">
			{/* Top Navbar (Distinct Customer Portal Style — No Admin Sidebar) */}
			<header className="sticky top-0 z-30 border-b border-border/80 bg-card/95 backdrop-blur">
				<div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 lg:px-6">
					<Link to="/dashboard" className="flex items-center gap-2.5">
						<div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
							<ShieldCheck className="h-5 w-5" />
						</div>
						<div>
							<div className="text-base font-bold leading-none text-foreground">ShareOTP</div>
							<div className="mt-0.5 text-[11px] text-muted-foreground">Customer Portal</div>
						</div>
					</Link>

					{/* Desktop Pill Navigation */}
					<nav className="hidden items-center gap-1 rounded-full border border-border/80 bg-muted/50 p-1 md:flex">
						{navItems.map((item) => {
							const Icon = item.icon;
							return (
								<NavLink
									key={item.to}
									to={item.to}
									end={item.exact}
									className={({ isActive }) =>
										cn(
											'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all',
											isActive
												? 'bg-primary text-primary-foreground shadow-sm'
												: 'text-muted-foreground hover:bg-background hover:text-foreground',
										)
									}
								>
									<Icon className="h-3.5 w-3.5" />
									<span>{item.label}</span>
								</NavLink>
							);
						})}
					</nav>

					<div className="flex items-center gap-2">
						<Button
							variant="outline"
							size="icon"
							className="h-9 w-9 rounded-full"
							onClick={onToggleTheme}
							title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
						>
							{theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
						</Button>

						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<button
									type="button"
									className="flex items-center gap-2 rounded-full border border-border bg-background py-1 pl-1 pr-3 text-left transition-colors hover:bg-accent"
								>
									<Avatar className="h-7 w-7">
										<AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{userInitial}</AvatarFallback>
									</Avatar>
									<span className="hidden max-w-[120px] truncate text-xs font-semibold text-foreground sm:inline">
										{user.username}
									</span>
								</button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="w-52">
								<DropdownMenuLabel>
									<div className="truncate text-sm font-semibold">{user.username}</div>
									<div className="text-[11px] font-normal text-muted-foreground">Customer Account</div>
								</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => navigate('/')}>
									<ExternalLink className="mr-2 h-4 w-4" />
									Landing Page
								</DropdownMenuItem>
								{canUseApiKeys ? (
									<DropdownMenuItem onClick={() => navigate('/dashboard/keys')}>
										<KeyRound className="mr-2 h-4 w-4" />
										API Keys
									</DropdownMenuItem>
								) : null}
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={onLogout} className="text-destructive focus:text-destructive">
									<LogOut className="mr-2 h-4 w-4" />
									Logout
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>
			</header>

			{/* Customer Main Content */}
			<main className="mx-auto w-full max-w-6xl px-4 py-6 pb-24 md:pb-8 lg:px-6">
				<Outlet />
			</main>

			{/* Mobile Bottom Navigation Bar (<md) */}
			<nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.05)] backdrop-blur md:hidden">
				<div
					className="grid h-16"
					style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
				>
					{navItems.map((item) => {
						const Icon = item.icon;
						const active = isPathActive(item);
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
				</div>
			</nav>
		</div>
	);
}
