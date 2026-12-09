import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Moon, ShieldCheck, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { getJson, postJson, type User } from '@/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { loginFormSchema, setupFormSchema, type LoginFormValues } from '@/lib/schemas';
import type { Theme } from '@/lib/theme';

interface LoginPageProps {
	theme: Theme;
	onToggleTheme: () => void;
	onLogin: (user: User) => void;
}

export function LoginPage({ theme, onToggleTheme, onLogin }: LoginPageProps): JSX.Element {
	const [setupNeeded, setSetupNeeded] = useState(false);

	useEffect(() => {
		getJson<{ needed: boolean }>('/api/auth/setup')
			.then((payload) => setSetupNeeded(payload.needed))
			.catch(() => setSetupNeeded(false));
	}, []);

	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<LoginFormValues>({
		resolver: zodResolver(setupNeeded ? setupFormSchema : loginFormSchema),
		defaultValues: { username: '', password: '' },
	});

	const onSubmit = async (values: LoginFormValues): Promise<void> => {
		try {
			if (setupNeeded) {
				await postJson('/api/auth/setup', values);
			}
			const payload = await postJson<{ user: User }>('/api/auth/login', values);
			onLogin(payload.user);
		} catch (error: unknown) {
			toast.error(error instanceof Error ? error.message : 'Sign in failed');
		}
	};

	return (
		<div className="relative flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
			<div className="pointer-events-none fixed inset-0 bg-[radial-gradient(900px_400px_at_50%_-10%,hsl(var(--primary)/0.12),transparent)]" />
			<div className="fixed left-4 top-4">
				<Button asChild variant="outline" size="sm" className="gap-1.5 rounded-full">
					<Link to="/">
						<ArrowLeft className="h-3.5 w-3.5" />
						Home
					</Link>
				</Button>
			</div>
			<div className="fixed right-4 top-4">
				<Button
					variant="outline"
					size="icon"
					className="rounded-full"
					onClick={onToggleTheme}
					title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
				>
					{theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
				</Button>
			</div>
			<Card className="relative w-full max-w-sm rounded-2xl p-8 shadow-sm">
				<div className="mb-6">
					<div className="mb-3 flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">
						<ShieldCheck className="h-4 w-4 text-primary" />
						Private Mail Console
					</div>
					<h1 className="text-2xl font-bold text-foreground">
						{setupNeeded ? 'Create the admin account' : 'ShareOTP'}
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						{setupNeeded
							? 'This inbox has no users yet. The first account becomes the admin.'
							: 'Sign in to access your dashboard.'}
					</p>
				</div>

				<form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
					<div className="space-y-1.5">
						<Label htmlFor="username">Username</Label>
						<Input id="username" autoComplete="username" autoFocus {...register('username')} />
						{errors.username ? <p className="text-xs text-destructive">{errors.username.message}</p> : null}
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="password">Password</Label>
						<Input
							id="password"
							type="password"
							autoComplete={setupNeeded ? 'new-password' : 'current-password'}
							{...register('password')}
						/>
						{errors.password ? <p className="text-xs text-destructive">{errors.password.message}</p> : null}
						{setupNeeded && !errors.password ? (
							<p className="text-xs text-muted-foreground">At least 8 characters.</p>
						) : null}
					</div>
					<Button type="submit" className="w-full" disabled={isSubmitting}>
						{isSubmitting ? 'Signing in…' : setupNeeded ? 'Create admin and sign in' : 'Sign in'}
					</Button>
				</form>
			</Card>
		</div>
	);
}
