import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
	ArrowRight,
	Copy,
	ExternalLink,
	Headphones,
	Inbox,
	MailCheck,
	PlayCircle,
	RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { getJson, type MailListItem, type MailListResponse, type User } from '@/api';
import { CategoryBadge } from '@/components/CategoryBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { parseCodeAndLink } from '@/lib/codeParser';
import { formatDate } from '@/lib/mail';

export function CustomerDashboardPage({ user }: { user: User }): JSX.Element {
	const navigate = useNavigate();
	const [items, setItems] = useState<MailListItem[]>([]);
	const [total, setTotal] = useState(0);
	const [isLoading, setIsLoading] = useState(true);
	const [autoRefresh, setAutoRefresh] = useState(true);

	const load = useCallback((silent = false) => {
		if (!silent) setIsLoading(true);
		getJson<MailListResponse>('/api/mails?page=1&pageSize=8')
			.then((payload) => {
				setItems(payload.items);
				setTotal(payload.total);
			})
			.catch((error: unknown) => {
				if (!silent) toast.error(error instanceof Error ? error.message : 'Unable to load dashboard');
			})
			.finally(() => {
				if (!silent) setIsLoading(false);
			});
	}, []);

	useEffect(() => {
		load(false);
	}, [load]);

	useEffect(() => {
		if (!autoRefresh) return;
		const timer = window.setInterval(() => load(true), 10_000);
		return () => window.clearInterval(timer);
	}, [autoRefresh, load]);

	const copyText = (value: string, label: string): void => {
		navigator.clipboard.writeText(value);
		toast.success(`${label} copied`);
	};

	const latest = items[0] ?? null;
	const latestParsed = parseCodeAndLink(latest?.code ?? null);

	return (
		<div className="space-y-4 sm:space-y-6">
			{/* Welcome + Auto-refresh Bar */}
			<Card className="p-4 sm:p-6">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<div className="min-w-0">
						<h1 className="break-words text-lg font-extrabold tracking-tight text-foreground sm:text-2xl">
							Welcome back, {user.username}
						</h1>
						<p className="mt-1 text-xs text-muted-foreground sm:text-sm">
							Your latest verification codes and login links appear here automatically.
						</p>
					</div>

					<div className="flex flex-wrap items-center gap-2 sm:gap-3">
						<label className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium text-foreground">
							<Switch checked={autoRefresh} onCheckedChange={setAutoRefresh} />
							<span>Auto-refresh (10s)</span>
						</label>

						<Button variant="outline" size="sm" className="gap-1.5 rounded-full" onClick={() => load(false)}>
							<RefreshCw className="h-3.5 w-3.5" />
							Refresh
						</Button>
					</div>
				</div>
			</Card>

			{/* Latest OTP / Verification Link Highlight Card */}
			{isLoading ? (
				<Card className="space-y-4 p-4 sm:p-6">
					<Skeleton className="h-5 w-44" />
					<Skeleton className="h-16 w-full rounded-xl" />
				</Card>
			) : latest ? (
				<Card className="overflow-hidden border-primary/25 p-4 shadow-sm sm:p-6">
					<div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="flex min-w-0 items-center gap-3">
							<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
								<MailCheck className="h-5 w-5" />
							</div>
							<div className="min-w-0">
								<div className="flex flex-wrap items-center gap-2">
									<span className="truncate text-base font-bold text-foreground">
										{latest.fromOrg || latest.fromAddr || 'Latest Mail'}
									</span>
									<CategoryBadge category={latest.category} />
								</div>
								<div className="mt-0.5 break-all text-xs text-muted-foreground">
									To: <span className="font-mono">{latest.toAddr || '-'}</span> · {formatDate(latest.createdAt)}
								</div>
							</div>
						</div>

						<Button
							variant="ghost"
							size="sm"
							className="w-fit gap-1.5 px-2 text-xs sm:px-3"
							onClick={() => navigate('/dashboard/inbox')}
						>
							Open Full Inbox ({total})
							<ArrowRight className="h-3.5 w-3.5" />
						</Button>
					</div>

					<div className="space-y-3 rounded-xl border border-border/80 bg-muted/40 p-3 sm:p-4">
						{latest.subject ? (
							<div className="break-words text-xs font-medium text-muted-foreground">{latest.subject}</div>
						) : null}

						{latestParsed.code ? (
							<div className="flex flex-col gap-3 rounded-xl border border-primary/25 bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3">
								<div className="min-w-0">
									<div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
										Verification Code
									</div>
									<div className="mt-0.5 break-all font-mono text-2xl font-extrabold tracking-[0.14em] text-primary sm:text-3xl sm:tracking-[0.2em]">
										{latestParsed.code}
									</div>
								</div>
								<Button className="w-full gap-1.5 rounded-xl sm:w-auto" onClick={() => copyText(latestParsed.code!, 'Code')}>
									<Copy className="h-4 w-4" />
									Copy Code
								</Button>
							</div>
						) : null}

						{latestParsed.link ? (
							<div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3">
								<div className="min-w-0 flex-1">
									<div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
										Verification Link
									</div>
									<div className="truncate font-mono text-xs text-foreground">{latestParsed.link}</div>
								</div>
								<div className="flex flex-wrap items-center gap-2">
									<Button
										variant="outline"
										size="sm"
										className="flex-1 gap-1.5 sm:flex-initial"
										onClick={() => copyText(latestParsed.link!, 'Link')}
									>
										<Copy className="h-3.5 w-3.5" />
										Copy
									</Button>
									<Button asChild size="sm" className="flex-1 gap-1.5 sm:flex-initial">
										<a href={latestParsed.link} target="_blank" rel="noopener noreferrer">
											<ExternalLink className="h-3.5 w-3.5" />
											Open Link
										</a>
									</Button>
								</div>
							</div>
						) : null}

						{latest.messagePreview ? (
							<pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-border bg-card p-3 font-sans text-xs leading-5 text-foreground">
								{latest.messagePreview}
							</pre>
						) : null}
					</div>
				</Card>
			) : (
				<Card className="p-8 text-center">
					<Inbox className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
					<h2 className="text-base font-bold text-foreground">No verification mails yet</h2>
					<p className="mt-1 text-xs text-muted-foreground">
						As soon as an authorized OTP or verification link arrives, it will show up here.
					</p>
				</Card>
			)}

			{/* Recent Feed + Helpful Shortcuts */}
			<div className="grid gap-4 sm:gap-6 lg:grid-cols-[1.4fr_0.8fr] [&>*]:min-w-0">
				<Card className="min-w-0 overflow-hidden p-4 sm:p-6">
					<div className="mb-4 flex items-center justify-between gap-2">
						<h2 className="text-base font-bold text-foreground">Recent Activity</h2>
						<Button variant="ghost" size="sm" className="gap-1 text-xs" onClick={() => navigate('/dashboard/inbox')}>
							View all
							<ArrowRight className="h-3.5 w-3.5" />
						</Button>
					</div>

					{items.length === 0 ? (
						<p className="py-6 text-center text-xs text-muted-foreground">Nothing to show yet.</p>
					) : (
						<div className="divide-y divide-border/80">
							{items.map((item) => {
								const parsed = parseCodeAndLink(item.code);
								return (
									<div
										key={item.id}
										className="flex flex-col gap-2.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
									>
										<div className="min-w-0 flex-1">
											<div className="flex flex-wrap items-center gap-2">
												<span className="truncate text-sm font-semibold text-foreground">
													{item.fromOrg || item.fromAddr || '-'}
												</span>
												<CategoryBadge category={item.category} />
											</div>
											<div className="mt-0.5 truncate text-xs text-muted-foreground">
												{item.subject || item.toAddr || '-'} · {formatDate(item.createdAt)}
											</div>
										</div>

										<div className="flex shrink-0 flex-wrap items-center gap-2">
											{parsed.code ? (
												<Button
													size="sm"
													variant="secondary"
													className="h-8 gap-1.5 font-mono text-xs font-bold text-primary"
													onClick={() => copyText(parsed.code!, 'Code')}
												>
													<Copy className="h-3 w-3" />
													{parsed.code}
												</Button>
											) : null}
											{parsed.link ? (
												<Button asChild size="sm" variant="outline" className="h-8 gap-1 text-xs">
													<a href={parsed.link} target="_blank" rel="noopener noreferrer">
														<ExternalLink className="h-3 w-3" />
														Open
													</a>
												</Button>
											) : null}
										</div>
									</div>
								);
							})}
						</div>
					)}
				</Card>

				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 [&>*]:min-w-0">
					<Card className="p-4 sm:p-5">
						<div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
							<PlayCircle className="h-5 w-5" />
						</div>
						<h3 className="text-sm font-bold text-foreground">Video Tutorials</h3>
						<p className="mt-1 text-xs text-muted-foreground">
							Watch quick step-by-step video guides on how to use your shared accounts.
						</p>
						<Button variant="outline" size="sm" className="mt-4 w-full gap-1.5" onClick={() => navigate('/dashboard/tutorials')}>
							Watch Tutorials
							<ArrowRight className="h-3.5 w-3.5" />
						</Button>
					</Card>

					<Card className="p-4 sm:p-5">
						<div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
							<Headphones className="h-5 w-5" />
						</div>
						<h3 className="text-sm font-bold text-foreground">Need Help?</h3>
						<p className="mt-1 text-xs text-muted-foreground">
							Reach out via WhatsApp, phone call, or direct message if you need support.
						</p>
						<Button size="sm" className="mt-4 w-full gap-1.5" onClick={() => navigate('/dashboard/help')}>
							Contact Support
							<ArrowRight className="h-3.5 w-3.5" />
						</Button>
					</Card>
				</div>
			</div>
		</div>
	);
}
