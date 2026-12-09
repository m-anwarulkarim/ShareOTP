import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, ShieldAlert, ShieldPlus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
	CATEGORIES,
	CATEGORY_LABELS,
	CONTENT_MODES,
	CONTENT_MODE_LABELS,
	SENSITIVE_CATEGORIES,
	deleteJson,
	getJson,
	postJson,
	type ContentMode,
	type GrantItem,
	type UserItem,
} from '@/api';
import { CategoryBadge } from '@/components/CategoryBadge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { createGrantFormSchema, type CreateGrantFormValues } from '@/lib/schemas';
import { cn } from '@/lib/utils';

function parseCategories(json: string): string[] {
	try {
		const parsed = JSON.parse(json);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

export function GrantsPage(): JSX.Element {
	const [users, setUsers] = useState<UserItem[]>([]);
	const [grants, setGrants] = useState<GrantItem[]>([]);
	const [isLoading, setIsLoading] = useState(true);

	const {
		register,
		control,
		handleSubmit,
		watch,
		setValue,
		reset,
		formState: { errors, isSubmitting },
	} = useForm<CreateGrantFormValues>({
		resolver: zodResolver(createGrantFormSchema),
		defaultValues: {
			userId: '',
			addressPattern: '',
			allowedCategories: ['login_code', 'registration'],
			contentMode: 'otp_and_link',
			showBody: false,
			allowSensitive: false,
		},
	});

	const selectedCategories = watch('allowedCategories');
	const hasSensitiveSelected = selectedCategories.some((c) => SENSITIVE_CATEGORIES.includes(c));
	const nonAdminUsers = users.filter((u) => u.role !== 'admin');

	const refresh = (): void => {
		setIsLoading(true);
		Promise.all([
			getJson<{ users: UserItem[] }>('/api/admin/users'),
			getJson<{ grants: GrantItem[] }>('/api/admin/grants'),
		])
			.then(([u, g]) => {
				setUsers(u.users);
				setGrants(g.grants);
			})
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to load grants'))
			.finally(() => setIsLoading(false));
	};

	useEffect(refresh, []);

	const toggleCategory = (category: (typeof CATEGORIES)[number]): void => {
		const next = selectedCategories.includes(category)
			? selectedCategories.filter((c) => c !== category)
			: [...selectedCategories, category];
		setValue('allowedCategories', next, { shouldValidate: true });
	};

	const onSubmit = async (values: CreateGrantFormValues): Promise<void> => {
		try {
			await postJson('/api/admin/grants', {
				userId: Number(values.userId),
				addressPattern: values.addressPattern.trim(),
				allowedCategories: values.allowedCategories,
				contentMode: values.contentMode as ContentMode,
				showBody: values.showBody,
				allowSensitive: values.allowSensitive,
			});
			toast.success('Grant created');
			reset({
				userId: values.userId,
				addressPattern: '',
				allowedCategories: ['login_code', 'registration'],
				contentMode: 'otp_and_link',
				showBody: false,
				allowSensitive: false,
			});
			refresh();
		} catch (error: unknown) {
			toast.error(error instanceof Error ? error.message : 'Unable to create grant');
		}
	};

	const deleteGrant = (id: number): void => {
		deleteJson(`/api/admin/grants/${id}`)
			.then(() => {
				toast.success('Grant removed');
				refresh();
			})
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to remove grant'));
	};

	return (
		<div className="grid gap-6 lg:grid-cols-[1fr_1.35fr] [&>*]:min-w-0">
			{/* Create Grant Form */}
			<Card className="h-fit p-6">
				<CardHeader className="p-0 pb-4">
					<CardTitle className="flex items-center gap-2">
						<ShieldPlus className="h-4 w-4 text-primary" />
						Create Access Grant
					</CardTitle>
					<div className="text-xs text-muted-foreground">
						Control exactly which email address, categories, and content type (OTP / Link / Message) a customer can see.
					</div>
				</CardHeader>

				<form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
					<div className="space-y-1.5">
						<Label>Customer</Label>
						<Controller
							control={control}
							name="userId"
							render={({ field }) => (
								<Select value={field.value} onValueChange={field.onChange}>
									<SelectTrigger>
										<SelectValue placeholder="Select a customer" />
									</SelectTrigger>
									<SelectContent>
										{nonAdminUsers.map((item) => (
											<SelectItem key={item.id} value={String(item.id)}>
												{item.username}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							)}
						/>
						{errors.userId ? <p className="text-xs text-destructive">{errors.userId.message}</p> : null}
					</div>

					<div className="space-y-1.5">
						<Label htmlFor="grant-pattern">Address Pattern</Label>
						<Input
							id="grant-pattern"
							placeholder="info@haqplus.com or *@haqplus.com"
							className="font-mono text-xs"
							{...register('addressPattern')}
						/>
						{errors.addressPattern ? <p className="text-xs text-destructive">{errors.addressPattern.message}</p> : null}
					</div>

					<div className="space-y-1.5">
						<Label>Visible Categories</Label>
						<div className="flex flex-wrap gap-2">
							{CATEGORIES.map((category) => {
								const selected = selectedCategories.includes(category);
								const sensitive = SENSITIVE_CATEGORIES.includes(category);
								return (
									<button
										key={category}
										type="button"
										onClick={() => toggleCategory(category)}
										className={cn(
											'rounded-full border px-3 py-1 font-mono text-[11px] font-medium transition-colors',
											selected
												? sensitive
													? 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
													: 'border-primary/40 bg-primary text-primary-foreground'
												: 'border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground',
										)}
									>
										{CATEGORY_LABELS[category]}
									</button>
								);
							})}
						</div>
						{errors.allowedCategories ? (
							<p className="text-xs text-destructive">{errors.allowedCategories.message}</p>
						) : null}
					</div>

					<div className="space-y-1.5">
						<Label>Delivery Content</Label>
						<Controller
							control={control}
							name="contentMode"
							render={({ field }) => (
								<div className="flex flex-wrap gap-2">
									{CONTENT_MODES.map((mode) => (
										<button
											key={mode}
											type="button"
											onClick={() => field.onChange(mode)}
											className={cn(
												'rounded-full border px-3 py-1 font-mono text-[11px] font-medium transition-colors',
												field.value === mode
													? 'border-primary/40 bg-primary text-primary-foreground'
													: 'border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground',
											)}
										>
											{CONTENT_MODE_LABELS[mode]}
										</button>
									))}
								</div>
							)}
						/>
					</div>

					<Controller
						control={control}
						name="showBody"
						render={({ field }) => (
							<div className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/40 p-3">
								<div>
									<div className="text-xs font-semibold text-foreground">Show Message Text</div>
									<div className="text-[11px] text-muted-foreground">Off = extracted OTP/link only</div>
								</div>
								<Switch checked={field.value} onCheckedChange={field.onChange} />
							</div>
						)}
					/>

					{hasSensitiveSelected ? (
						<Alert variant="destructive" className="bg-red-500/10">
							<ShieldAlert className="h-4 w-4" />
							<AlertDescription className="text-xs">
								<Controller
									control={control}
									name="allowSensitive"
									render={({ field }) => (
										<label className="flex cursor-pointer items-start gap-2.5">
											<Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(Boolean(v))} className="mt-0.5" />
											<span>
												Password reset and account security mail can take over accounts. Confirm to allow sensitive categories.
											</span>
										</label>
									)}
								/>
							</AlertDescription>
						</Alert>
					) : null}

					<Button type="submit" disabled={isSubmitting} className="w-full gap-2">
						<Plus className="h-4 w-4" />
						{isSubmitting ? 'Creating…' : 'Create Grant'}
					</Button>
				</form>
			</Card>

			{/* Grants Table */}
			<Card className="p-6">
				<CardHeader className="p-0 pb-4">
					<CardTitle>Active Grants ({grants.length})</CardTitle>
					<div className="text-xs text-muted-foreground">Customers see nothing until you create a grant for them.</div>
				</CardHeader>

				<div className="overflow-hidden rounded-xl border border-border/80">
					<Table>
						<TableHeader className="bg-muted/60">
							<TableRow>
								<TableHead>User</TableHead>
								<TableHead>Pattern</TableHead>
								<TableHead>Rules</TableHead>
								<TableHead className="text-right" />
							</TableRow>
						</TableHeader>
						<TableBody>
							{isLoading ? (
								[1, 2].map((i) => (
									<TableRow key={i}>
										<TableCell><Skeleton className="h-4 w-24" /></TableCell>
										<TableCell><Skeleton className="h-4 w-32" /></TableCell>
										<TableCell><Skeleton className="h-5 w-40" /></TableCell>
										<TableCell />
									</TableRow>
								))
							) : grants.length === 0 ? (
								<TableRow>
									<TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
										No grants yet. Create one on the left.
									</TableCell>
								</TableRow>
							) : (
								grants.map((grant) => (
									<TableRow key={grant.id}>
										<TableCell className="font-medium text-foreground">{grant.username}</TableCell>
										<TableCell className="max-w-[170px] truncate font-mono text-xs text-muted-foreground">
											{grant.addressPattern}
										</TableCell>
										<TableCell>
											<div className="flex flex-wrap gap-1">
												{parseCategories(grant.allowedCategories).map((category) => (
													<CategoryBadge key={category} category={category} />
												))}
												{grant.contentMode ? (
													<span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-sky-700 dark:text-sky-300">
														{CONTENT_MODE_LABELS[grant.contentMode] ?? grant.contentMode}
													</span>
												) : null}
												{grant.showBody ? (
													<span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
														message visible
													</span>
												) : null}
												{grant.allowSensitive ? (
													<span className="rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-red-700 dark:text-red-300">
														sensitive allowed
													</span>
												) : null}
											</div>
										</TableCell>
										<TableCell className="text-right">
											<Button
												variant="ghost"
												size="icon"
												className="h-8 w-8 text-muted-foreground hover:text-destructive"
												onClick={() => deleteGrant(grant.id)}
											>
												<Trash2 className="h-4 w-4" />
											</Button>
										</TableCell>
									</TableRow>
								))
							)}
						</TableBody>
					</Table>
				</div>
			</Card>
		</div>
	);
}
