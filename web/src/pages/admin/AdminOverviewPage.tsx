import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
	ArrowRight,
	Inbox,
	MailCheck,
	PlayCircle,
	Plus,
	ShieldPlus,
	TriangleAlert,
	Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { getJson, type AdminStatsResponse } from '@/api';
import { CategoryBadge } from '@/components/CategoryBadge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate } from '@/lib/mail';

export function AdminOverviewPage(): JSX.Element {
	const navigate = useNavigate();
	const [data, setData] = useState<AdminStatsResponse | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		setIsLoading(true);
		getJson<AdminStatsResponse>('/api/admin/stats')
			.then(setData)
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to load admin overview'))
			.finally(() => setIsLoading(false));
	}, []);

	const cards = [
		{
			label: "Today's Mails",
			value: data?.stats.todayMails ?? 0,
			icon: MailCheck,
			tone: 'bg-primary/10 text-primary',
			onClick: () => navigate('/admin/inbox'),
		},
		{
			label: 'Total Extracted',
			value: data?.stats.totalMails ?? 0,
			icon: Inbox,
			tone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
			onClick: () => navigate('/admin/inbox'),
		},
		{
			label: 'Customers',
			value: data?.stats.totalUsers ?? 0,
			icon: Users,
			tone: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
			onClick: () => navigate('/admin/users'),
		},
		{
			label: 'Active Grants',
			value: data?.stats.totalGrants ?? 0,
			icon: ShieldPlus,
			tone: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
			onClick: () => navigate('/admin/grants'),
		},
		{
			label: 'Unprocessed',
			value: data?.stats.unprocessedCount ?? 0,
			icon: TriangleAlert,
			tone: 'bg-red-500/10 text-red-600 dark:text-red-400',
			onClick: () => navigate('/admin/unprocessed'),
		},
	];

	return (
		<div className="space-y-6">
			{/* Quick Actions Banner */}
			<Card className="p-6">
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div>
						<h2 className="text-lg font-bold text-foreground">Admin Control Center</h2>
						<p className="text-sm text-muted-foreground">
							Monitor incoming OTP traffic, manage customer access grants, and publish tutorials.
						</p>
					</div>

					<div className="flex flex-wrap items-center gap-2">
						<Button variant="outline" size="sm" className="gap-1.5" onClick={() => navigate('/admin/users')}>
							<Plus className="h-4 w-4" />
							Add Customer
						</Button>
						<Button variant="outline" size="sm" className="gap-1.5" onClick={() => navigate('/admin/tutorials/new')}>
							<PlayCircle className="h-4 w-4" />
							Add Tutorial
						</Button>
						<Button size="sm" className="gap-1.5" onClick={() => navigate('/admin/grants')}>
							<ShieldPlus className="h-4 w-4" />
							Create Grant
						</Button>
					</div>
				</div>
			</Card>

			{/* Stats Cards */}
			<div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5 [&>*]:min-w-0">
				{cards.map((card) => {
					const Icon = card.icon;
					return (
						<Card
							key={card.label}
							onClick={card.onClick}
							className="cursor-pointer p-5 transition-shadow hover:shadow-md"
						>
							<div className="flex items-center justify-between">
								<span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
									{card.label}
								</span>
								<div className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.tone}`}>
									<Icon className="h-4 w-4" />
								</div>
							</div>
							<div className="mt-3 text-2xl font-extrabold text-foreground">
								{isLoading ? <Skeleton className="h-8 w-16" /> : card.value}
							</div>
						</Card>
					);
				})}
			</div>

			{/* Recent Incoming Mails */}
			<Card className="p-6">
				<CardHeader className="flex-row items-center justify-between space-y-0 p-0 pb-4">
					<div>
						<CardTitle>Recent Incoming Mails</CardTitle>
						<div className="text-xs text-muted-foreground">Latest 6 mails processed by the worker.</div>
					</div>
					<Button variant="outline" size="sm" className="gap-1.5" onClick={() => navigate('/admin/inbox')}>
						Open Inspector
						<ArrowRight className="h-3.5 w-3.5" />
					</Button>
				</CardHeader>

				<div className="overflow-hidden rounded-xl border border-border/80">
					<Table>
						<TableHeader className="bg-muted/60">
							<TableRow>
								<TableHead>From</TableHead>
								<TableHead className="hidden sm:table-cell">To</TableHead>
								<TableHead>Extracted</TableHead>
								<TableHead>Category</TableHead>
								<TableHead className="hidden md:table-cell">Time</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{isLoading ? (
								[1, 2, 3].map((i) => (
									<TableRow key={i}>
										<TableCell><Skeleton className="h-4 w-28" /></TableCell>
										<TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-32" /></TableCell>
										<TableCell><Skeleton className="h-4 w-20" /></TableCell>
										<TableCell><Skeleton className="h-5 w-20" /></TableCell>
										<TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-28" /></TableCell>
									</TableRow>
								))
							) : !data || data.recentMails.length === 0 ? (
								<TableRow>
									<TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
										No mails received yet.
									</TableCell>
								</TableRow>
							) : (
								data.recentMails.map((mail) => (
									<TableRow
										key={mail.id}
										className="cursor-pointer"
										onClick={() => navigate('/admin/inbox')}
									>
										<TableCell className="font-medium text-foreground">{mail.fromOrg || mail.fromAddr || '-'}</TableCell>
										<TableCell className="hidden font-mono text-xs text-muted-foreground sm:table-cell">
											{mail.toAddr || '-'}
										</TableCell>
										<TableCell className="max-w-[160px] truncate font-mono text-xs font-semibold text-primary">
											{mail.code || '-'}
										</TableCell>
										<TableCell>
											<CategoryBadge category={mail.category} />
										</TableCell>
										<TableCell className="hidden text-xs text-muted-foreground md:table-cell">
											{formatDate(mail.createdAt)}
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
