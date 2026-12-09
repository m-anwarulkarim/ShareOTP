import type { RawMailStatus } from '@/api';
import { cn } from '@/lib/utils';

export const STATUS_LABELS: Record<RawMailStatus, string> = {
	ai_failed: 'AI failed',
	error: 'Error',
	pending: 'Pending',
	no_code: 'No code',
	promotional: 'Promotional',
	unknown: 'Unknown',
	extracted: 'Extracted',
};

const STYLES: Record<RawMailStatus, string> = {
	ai_failed: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300',
	error: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300',
	pending: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
	no_code: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
	promotional: 'border-border bg-secondary text-secondary-foreground',
	unknown: 'border-dashed border-border bg-transparent text-muted-foreground',
	extracted: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
};

export function StatusBadge({ status, className }: { status: string; className?: string }): JSX.Element {
	const known = status in STYLES ? (status as RawMailStatus) : null;
	return (
		<span
			className={cn(
				'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium leading-4',
				known ? STYLES[known] : STYLES.unknown,
				className,
			)}
		>
			{known ? STATUS_LABELS[known] : status}
		</span>
	);
}
