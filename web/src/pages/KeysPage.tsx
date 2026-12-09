import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Copy, KeyRound, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { deleteJson, getJson, postJson, type ApiKeyItem } from '@/api';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { createApiKeyFormSchema, type CreateApiKeyFormValues } from '@/lib/schemas';

function formatDate(value: string | null): string {
	if (!value) return '-';
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export function KeysPage(): JSX.Element {
	const [keys, setKeys] = useState<ApiKeyItem[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [freshKey, setFreshKey] = useState<string | null>(null);

	const mcpUrl = `${window.location.origin}/mcp`;

	const {
		register,
		handleSubmit,
		reset,
		formState: { errors, isSubmitting },
	} = useForm<CreateApiKeyFormValues>({
		resolver: zodResolver(createApiKeyFormSchema),
		defaultValues: { name: '' },
	});

	const refresh = (): void => {
		setIsLoading(true);
		getJson<{ keys: ApiKeyItem[] }>('/api/keys')
			.then((payload) => setKeys(payload.keys))
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to load keys'))
			.finally(() => setIsLoading(false));
	};

	useEffect(refresh, []);

	const onSubmit = async (values: CreateApiKeyFormValues): Promise<void> => {
		try {
			const payload = await postJson<{ id: number; key: string }>('/api/keys', {
				name: values.name.trim() || 'default',
			});
			setFreshKey(payload.key);
			reset();
			refresh();
		} catch (error: unknown) {
			toast.error(error instanceof Error ? error.message : 'Unable to create key');
		}
	};

	const revokeKey = (id: number): void => {
		deleteJson(`/api/keys/${id}`)
			.then(() => {
				toast.success('Key revoked');
				refresh();
			})
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to revoke key'));
	};

	const copy = (value: string, label: string): void => {
		navigator.clipboard.writeText(value);
		toast.success(`${label} copied`);
	};

	return (
		<div className="grid gap-6 lg:grid-cols-[1fr_1fr] [&>*]:min-w-0">
			<Card className="p-6">
				<CardHeader className="p-0 pb-4">
					<CardTitle className="flex items-center gap-2">
						<KeyRound className="h-4 w-4 text-primary" />
						API Keys
					</CardTitle>
					<div className="text-xs text-muted-foreground">
						Keys let MCP clients read mail as you, with the same access you have here.
					</div>
				</CardHeader>

				<form onSubmit={handleSubmit(onSubmit)} className="mb-4 space-y-1.5">
					<div className="flex gap-2">
						<Input placeholder="Key name, e.g. claude-code" {...register('name')} />
						<Button type="submit" disabled={isSubmitting} className="gap-2">
							<Plus className="h-4 w-4" />
							Create key
						</Button>
					</div>
					{errors.name ? <p className="text-xs text-destructive">{errors.name.message}</p> : null}
				</form>

				{freshKey ? (
					<div className="mb-4 rounded-xl border border-primary/30 bg-primary/10 p-3">
						<div className="mb-2 text-xs font-medium text-foreground">
							Copy this key now. It won't be shown again.
						</div>
						<div className="flex items-center gap-2">
							<code className="flex-1 truncate rounded-md border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-primary">
								{freshKey}
							</code>
							<Button variant="outline" size="sm" className="h-7 gap-1.5 text-xs" onClick={() => copy(freshKey, 'Key')}>
								<Copy className="h-3 w-3" />
								Copy
							</Button>
						</div>
					</div>
				) : null}

				<div className="overflow-hidden rounded-xl border border-border/80">
					<Table>
						<TableHeader className="bg-muted/60">
							<TableRow>
								<TableHead>Name</TableHead>
								<TableHead className="hidden sm:table-cell">Created</TableHead>
								<TableHead className="hidden sm:table-cell">Last used</TableHead>
								<TableHead className="text-right" />
							</TableRow>
						</TableHeader>
						<TableBody>
							{isLoading ? (
								[1, 2].map((i) => (
									<TableRow key={i}>
										<TableCell><Skeleton className="h-4 w-24" /></TableCell>
										<TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-28" /></TableCell>
										<TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-28" /></TableCell>
										<TableCell />
									</TableRow>
								))
							) : keys.length === 0 ? (
								<TableRow>
									<TableCell colSpan={4} className="py-6 text-center text-muted-foreground">
										No keys yet. Create one to connect an MCP client.
									</TableCell>
								</TableRow>
							) : (
								keys.map((key) => (
									<TableRow key={key.id}>
										<TableCell className="font-medium text-foreground">{key.name}</TableCell>
										<TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
											{formatDate(key.createdAt)}
										</TableCell>
										<TableCell className="hidden text-xs text-muted-foreground sm:table-cell">
											{formatDate(key.lastUsedAt)}
										</TableCell>
										<TableCell className="text-right">
											<Button
												variant="ghost"
												size="icon"
												className="h-8 w-8 text-muted-foreground hover:text-destructive"
												onClick={() => revokeKey(key.id)}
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

			<Card className="p-6">
				<CardHeader className="p-0 pb-4">
					<CardTitle>Connect an MCP client</CardTitle>
					<div className="text-xs text-muted-foreground">
						The server exposes list_addresses, list_codes, get_latest_code, and wait_for_code.
					</div>
				</CardHeader>

				<div className="space-y-4 text-sm text-foreground">
					<div>
						<div className="mb-1.5 text-xs uppercase tracking-[0.08em] text-muted-foreground">Server URL</div>
						<div className="flex items-center gap-2">
							<code className="flex-1 truncate rounded-md border border-border bg-muted/50 px-2.5 py-1.5 font-mono text-xs">
								{mcpUrl}
							</code>
							<Button variant="outline" size="sm" className="h-7 gap-1.5 text-xs" onClick={() => copy(mcpUrl, 'URL')}>
								<Copy className="h-3 w-3" />
								Copy
							</Button>
						</div>
					</div>

					<div>
						<div className="mb-1.5 text-xs uppercase tracking-[0.08em] text-muted-foreground">Claude Code</div>
						<pre className="overflow-auto rounded-lg border border-border/80 bg-muted/50 p-3 font-mono text-xs leading-6 text-foreground">
{`claude mcp add --transport http authinbox \\
  ${mcpUrl} \\
  --header "Authorization: Bearer <your-key>"`}
						</pre>
					</div>

					<p className="text-xs text-muted-foreground">
						Authenticate with the Authorization header, value "Bearer" plus your key. Revoking a key here cuts that client off immediately.
					</p>
				</div>
			</Card>
		</div>
	);
}
