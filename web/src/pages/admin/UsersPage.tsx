import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { deleteJson, getJson, patchJson, postJson, type User, type UserItem } from '@/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { createUserFormSchema, type CreateUserFormValues } from '@/lib/schemas';
import { cn } from '@/lib/utils';

export function UsersPage({ currentUser }: { currentUser: User }): JSX.Element {
	const [users, setUsers] = useState<UserItem[]>([]);
	const [isLoading, setIsLoading] = useState(true);

	const {
		register,
		control,
		handleSubmit,
		watch,
		reset,
		formState: { errors, isSubmitting },
	} = useForm<CreateUserFormValues>({
		resolver: zodResolver(createUserFormSchema),
		defaultValues: {
			username: '',
			password: '',
			role: 'user',
			allowApiKeys: false,
		},
	});

	const selectedRole = watch('role');

	const refresh = (): void => {
		setIsLoading(true);
		getJson<{ users: UserItem[] }>('/api/admin/users')
			.then((payload) => setUsers(payload.users))
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to load users'))
			.finally(() => setIsLoading(false));
	};

	useEffect(refresh, []);

	const onSubmit = async (values: CreateUserFormValues): Promise<void> => {
		try {
			await postJson('/api/admin/users', {
				username: values.username,
				password: values.password,
				role: values.role,
				allowApiKeys: values.role === 'admin' ? true : values.allowApiKeys,
			});
			toast.success(`User ${values.username} created`);
			reset();
			refresh();
		} catch (error: unknown) {
			toast.error(error instanceof Error ? error.message : 'Unable to create user');
		}
	};

	const toggleUserApiKeys = (target: UserItem, next: boolean): void => {
		patchJson(`/api/admin/users/${target.id}`, { allowApiKeys: next })
			.then(() => {
				toast.success(`API Keys ${next ? 'enabled' : 'disabled'} for ${target.username}`);
				refresh();
			})
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to update user'));
	};

	const deleteUser = (target: UserItem): void => {
		if (!window.confirm(`Delete user ${target.username}? Their grants and API keys go with them.`)) return;
		deleteJson(`/api/admin/users/${target.id}`)
			.then(() => {
				toast.success(`User ${target.username} deleted`);
				refresh();
			})
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to delete user'));
	};

	return (
		<div className="grid gap-6 lg:grid-cols-[0.95fr_1.35fr] [&>*]:min-w-0">
			{/* Create User Form */}
			<Card className="h-fit p-6">
				<CardHeader className="p-0 pb-4">
					<CardTitle className="flex items-center gap-2">
						<Users className="h-4 w-4 text-primary" />
						Create Customer / User
					</CardTitle>
					<div className="text-xs text-muted-foreground">
						Admins see everything. Users only see mails allowed in Access Grants.
					</div>
				</CardHeader>

				<form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
					<div className="space-y-1.5">
						<Label htmlFor="new-username">Username</Label>
						<Input id="new-username" placeholder="e.g. customer1" {...register('username')} />
						{errors.username ? <p className="text-xs text-destructive">{errors.username.message}</p> : null}
					</div>

					<div className="space-y-1.5">
						<Label htmlFor="new-password">Password</Label>
						<Input id="new-password" type="password" autoComplete="new-password" {...register('password')} />
						{errors.password ? <p className="text-xs text-destructive">{errors.password.message}</p> : null}
					</div>

					<div className="space-y-1.5">
						<Label>Role</Label>
						<Controller
							control={control}
							name="role"
							render={({ field }) => (
								<div className="flex gap-2">
									{(['user', 'admin'] as const).map((role) => (
										<button
											key={role}
											type="button"
											onClick={() => field.onChange(role)}
											className={cn(
												'rounded-full border px-4 py-1.5 text-xs font-medium transition-colors',
												field.value === role
													? 'border-primary/40 bg-primary text-primary-foreground'
													: 'border-border bg-background text-muted-foreground hover:bg-accent',
											)}
										>
											{role}
										</button>
									))}
								</div>
							)}
						/>
					</div>

					{selectedRole === 'user' ? (
						<Controller
							control={control}
							name="allowApiKeys"
							render={({ field }) => (
								<div className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/40 p-3">
									<div>
										<div className="text-xs font-semibold text-foreground">Allow API Keys</div>
										<div className="text-[11px] text-muted-foreground">Off by default — enable only if requested</div>
									</div>
									<Switch checked={field.value} onCheckedChange={field.onChange} />
								</div>
							)}
						/>
					) : null}

					<Button type="submit" disabled={isSubmitting} className="w-full gap-2">
						<Plus className="h-4 w-4" />
						{isSubmitting ? 'Creating…' : 'Create User'}
					</Button>
				</form>
			</Card>

			{/* Users Table */}
			<Card className="p-6">
				<CardHeader className="p-0 pb-4">
					<CardTitle>All Users ({users.length})</CardTitle>
					<div className="text-xs text-muted-foreground">Toggle API Key access or remove accounts anytime.</div>
				</CardHeader>

				<div className="overflow-hidden rounded-xl border border-border/80">
					<Table>
						<TableHeader className="bg-muted/60">
							<TableRow>
								<TableHead>User</TableHead>
								<TableHead>Role</TableHead>
								<TableHead>API Keys</TableHead>
								<TableHead className="text-right">Action</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{isLoading ? (
								[1, 2, 3].map((i) => (
									<TableRow key={i}>
										<TableCell><Skeleton className="h-4 w-28" /></TableCell>
										<TableCell><Skeleton className="h-5 w-14" /></TableCell>
										<TableCell><Skeleton className="h-5 w-10" /></TableCell>
										<TableCell className="text-right"><Skeleton className="ml-auto h-8 w-8" /></TableCell>
									</TableRow>
								))
							) : (
								users.map((item) => (
									<TableRow key={item.id}>
										<TableCell className="font-medium text-foreground">
											{item.username}
											{item.id === currentUser.id ? (
												<span className="ml-2 text-xs text-muted-foreground">(you)</span>
											) : null}
										</TableCell>
										<TableCell>
											<Badge variant={item.role === 'admin' ? 'default' : 'secondary'} className="font-mono text-[11px]">
												{item.role}
											</Badge>
										</TableCell>
										<TableCell>
											{item.role === 'admin' ? (
												<span className="font-mono text-xs text-muted-foreground">always</span>
											) : (
												<div className="flex items-center gap-2">
													<Switch
														checked={Boolean(item.allowApiKeys)}
														onCheckedChange={(checked) => toggleUserApiKeys(item, checked)}
													/>
													<span className="text-xs text-muted-foreground">
														{item.allowApiKeys ? 'Enabled' : 'Disabled'}
													</span>
												</div>
											)}
										</TableCell>
										<TableCell className="text-right">
											{item.id !== currentUser.id ? (
												<Button
													variant="ghost"
													size="icon"
													className="h-8 w-8 text-muted-foreground hover:text-destructive"
													onClick={() => deleteUser(item)}
												>
													<Trash2 className="h-4 w-4" />
												</Button>
											) : null}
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
