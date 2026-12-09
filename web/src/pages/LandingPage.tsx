import { Link } from 'react-router-dom';
import {
	ArrowRight,
	CheckCircle2,
	Copy,
	Headphones,
	Lock,
	MailCheck,
	Moon,
	PlayCircle,
	RefreshCw,
	ShieldCheck,
	Sparkles,
	Sun,
	Zap,
} from 'lucide-react';
import type { User } from '@/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { Theme } from '@/lib/theme';

interface LandingPageProps {
	user: User | null;
	theme: Theme;
	onToggleTheme: () => void;
}

const FEATURES = [
	{
		icon: Zap,
		title: 'Instant OTP & Link Delivery',
		description:
			'Verification codes and magic login links are extracted automatically within seconds of email arrival.',
	},
	{
		icon: Lock,
		title: 'Strict Role & Grant Privacy',
		description:
			'Customers only see what you allow—choose OTP only, Link only, or full notifications while blocking sensitive resets.',
	},
	{
		icon: RefreshCw,
		title: 'Live Auto-Refresh Portal',
		description:
			'Customers can keep their dashboard open and watch new codes appear automatically with one-click copy.',
	},
	{
		icon: Headphones,
		title: 'Built-in Help & Tutorials',
		description:
			'Dedicated YouTube video guides and one-tap WhatsApp, phone, or direct message support built right in.',
	},
];

const STEPS = [
	{
		step: '01',
		title: 'Sign In to Your Portal',
		description: 'Use the account credentials provided by your admin to access your private ShareOTP dashboard.',
	},
	{
		step: '02',
		title: 'Request Your Login Code',
		description: 'Trigger an OTP or verification link on your shared service as usual—our system catches it instantly.',
	},
	{
		step: '03',
		title: 'Copy & Verify in One Click',
		description: 'Your latest OTP or link pops up cleanly on your dashboard ready for one-click copy.',
	},
];

const FAQS = [
	{
		q: 'How fast do verification codes appear?',
		a: 'Emails arrive directly on Cloudflare edge workers and appear in your dashboard within 1 to 3 seconds.',
	},
	{
		q: 'Can other customers see my codes or emails?',
		a: 'No. Every account has isolated SQL-enforced grants so each customer only sees their authorized addresses and categories.',
	},
	{
		q: 'What if I need help logging in?',
		a: 'Once signed in, open Tutorials for step-by-step video guides or visit Help Center to contact support via WhatsApp or phone.',
	},
];

export function LandingPage({ user, theme, onToggleTheme }: LandingPageProps): JSX.Element {
	const dashboardHref = user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/login';

	return (
		<div className="min-h-screen bg-background text-foreground">
			{/* Top Navbar */}
			<header className="sticky top-0 z-40 border-b border-border/80 bg-card/90 backdrop-blur">
				<div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 lg:px-6">
					<Link to="/" className="flex items-center gap-2.5">
						<div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
							<ShieldCheck className="h-5 w-5" />
						</div>
						<span className="text-lg font-extrabold tracking-tight text-foreground">ShareOTP</span>
					</Link>

					<nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
						<a href="#features" className="transition-colors hover:text-foreground">
							Features
						</a>
						<a href="#how-it-works" className="transition-colors hover:text-foreground">
							How It Works
						</a>
						<a href="#faq" className="transition-colors hover:text-foreground">
							FAQ
						</a>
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

						<Button asChild size="sm" className="h-9 gap-1.5 rounded-full px-4">
							<Link to={dashboardHref}>
								<span>{user ? (user.role === 'admin' ? 'Admin Panel' : 'My Dashboard') : 'Login'}</span>
								<ArrowRight className="h-3.5 w-3.5" />
							</Link>
						</Button>
					</div>
				</div>
			</header>

			{/* Hero Section */}
			<section className="relative overflow-hidden py-16 sm:py-24">
				<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(950px_420px_at_50%_-10%,hsl(var(--primary)/0.14),transparent)]" />
				<div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 lg:grid-cols-[1.1fr_0.9fr] lg:px-6">
					<div>
						<Badge variant="secondary" className="mb-4 gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-primary">
							<Sparkles className="h-3.5 w-3.5" />
							Instant Shared OTP & Verification Portal
						</Badge>
						<h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
							Get Your Login Codes & Verification Links in Seconds
						</h1>
						<p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
							A clean, private inbox portal built for shared accounts. Receive instant OTP codes and verification links
							without exposing sensitive emails or passwords.
						</p>

						<div className="mt-8 flex flex-wrap items-center gap-3">
							<Button asChild size="lg" className="h-11 gap-2 rounded-full px-6 text-sm font-semibold shadow-sm">
								<Link to={dashboardHref}>
									<span>{user ? 'Open Dashboard' : 'Customer Login'}</span>
									<ArrowRight className="h-4 w-4" />
								</Link>
							</Button>
							<Button asChild variant="outline" size="lg" className="h-11 rounded-full px-6 text-sm font-semibold">
								<a href="#how-it-works">See How It Works</a>
							</Button>
						</div>

						<div className="mt-8 flex flex-wrap items-center gap-5 text-xs font-medium text-muted-foreground">
							<span className="inline-flex items-center gap-1.5">
								<CheckCircle2 className="h-4 w-4 text-emerald-500" />
								Real-time edge delivery
							</span>
							<span className="inline-flex items-center gap-1.5">
								<CheckCircle2 className="h-4 w-4 text-emerald-500" />
								Mobile & desktop friendly
							</span>
							<span className="inline-flex items-center gap-1.5">
								<CheckCircle2 className="h-4 w-4 text-emerald-500" />
								Video guides & WhatsApp support
							</span>
						</div>
					</div>

					{/* Preview Card Mockup */}
					<Card className="relative min-w-0 overflow-hidden rounded-2xl border-border/80 p-4 shadow-lg sm:p-6">
						<div className="mb-4 flex items-center justify-between">
							<div className="flex items-center gap-2.5">
								<div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
									<MailCheck className="h-5 w-5" />
								</div>
								<div>
									<div className="text-sm font-bold text-foreground">Latest Verification Code</div>
									<div className="text-[11px] text-muted-foreground">Auto-synced · Just now</div>
								</div>
							</div>
							<Badge className="rounded-full bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300">
								Live
							</Badge>
						</div>

						<div className="space-y-3 rounded-xl border border-border/80 bg-muted/40 p-4">
							<div className="flex items-center justify-between text-xs">
								<span className="font-semibold text-foreground">ChatGPT · Login Code</span>
								<span className="font-mono text-muted-foreground">info@haqplus.com</span>
							</div>
							<div className="flex items-center justify-between rounded-xl border border-primary/25 bg-card px-4 py-3">
								<span className="font-mono text-2xl font-extrabold tracking-[0.22em] text-primary">352249</span>
								<span className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
									<Copy className="h-3.5 w-3.5" />
									Copy Code
								</span>
							</div>
						</div>

						<div className="mt-4 grid grid-cols-2 gap-3 text-xs">
							<div className="flex items-center gap-2 rounded-xl border border-border/80 bg-background p-3">
								<PlayCircle className="h-4 w-4 text-primary" />
								<span className="font-medium text-foreground">Video Tutorials</span>
							</div>
							<div className="flex items-center gap-2 rounded-xl border border-border/80 bg-background p-3">
								<Headphones className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
								<span className="font-medium text-foreground">Direct Support</span>
							</div>
						</div>
					</Card>
				</div>
			</section>

			{/* Features */}
			<section id="features" className="border-t border-border/70 bg-card/40 py-16">
				<div className="mx-auto max-w-6xl px-4 lg:px-6">
					<div className="mb-10 max-w-2xl">
						<Badge variant="outline" className="mb-2 rounded-full font-mono text-[11px] uppercase">
							Features
						</Badge>
						<h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
							Designed for Speed, Clarity & Privacy
						</h2>
						<p className="mt-2 text-sm text-muted-foreground">
							Separate experiences for customers and admins—so everyone gets exactly what they need.
						</p>
					</div>

					<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
						{FEATURES.map((f) => {
							const Icon = f.icon;
							return (
								<Card key={f.title} className="p-6 transition-shadow hover:shadow-md">
									<div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
										<Icon className="h-5 w-5" />
									</div>
									<h3 className="text-base font-bold text-foreground">{f.title}</h3>
									<p className="mt-2 text-xs leading-relaxed text-muted-foreground">{f.description}</p>
								</Card>
							);
						})}
					</div>
				</div>
			</section>

			{/* How It Works */}
			<section id="how-it-works" className="border-t border-border/70 py-16">
				<div className="mx-auto max-w-6xl px-4 lg:px-6">
					<div className="mb-10 max-w-2xl">
						<Badge variant="outline" className="mb-2 rounded-full font-mono text-[11px] uppercase">
							Workflow
						</Badge>
						<h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
							How It Works in 3 Simple Steps
						</h2>
					</div>

					<div className="grid gap-5 md:grid-cols-3">
						{STEPS.map((item) => (
							<Card key={item.step} className="p-6">
								<div className="mb-3 font-mono text-xs font-bold uppercase tracking-widest text-primary">
									Step {item.step}
								</div>
								<h3 className="text-base font-bold text-foreground">{item.title}</h3>
								<p className="mt-2 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
							</Card>
						))}
					</div>
				</div>
			</section>

			{/* FAQ */}
			<section id="faq" className="border-t border-border/70 bg-card/40 py-16">
				<div className="mx-auto max-w-4xl px-4 lg:px-6">
					<div className="mb-8 text-center">
						<Badge variant="outline" className="mb-2 rounded-full font-mono text-[11px] uppercase">
							FAQ
						</Badge>
						<h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
							Frequently Asked Questions
						</h2>
					</div>

					<div className="space-y-4">
						{FAQS.map((item) => (
							<Card key={item.q} className="p-5">
								<h3 className="text-sm font-bold text-foreground">{item.q}</h3>
								<p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{item.a}</p>
							</Card>
						))}
					</div>
				</div>
			</section>

			<Separator />

			{/* Footer */}
			<footer className="bg-card py-8">
				<div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-muted-foreground lg:px-6">
					<div className="flex items-center gap-2 font-semibold text-foreground">
						<ShieldCheck className="h-4 w-4 text-primary" />
						ShareOTP · {window.location.host}
					</div>
					<div className="flex items-center gap-4">
						<Link to={dashboardHref} className="font-medium text-primary hover:underline">
							{user ? 'Open Dashboard' : 'Customer Login'}
						</Link>
					</div>
				</div>
			</footer>
		</div>
	);
}
