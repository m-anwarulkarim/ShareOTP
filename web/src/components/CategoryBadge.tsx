import { CATEGORY_LABELS } from '@/api';
import { cn } from '@/lib/utils';

const STYLES: Record<string, string> = {
	login_code: 'border-primary/30 bg-primary/10 text-primary',
	registration: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
	payment: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
	password_reset: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300',
	account_security: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300',
	legacy: 'border-border bg-transparent text-muted-foreground border-dashed',
	other: 'border-border bg-secondary text-secondary-foreground',
};

export function CategoryBadge({ category, className }: { category: string; className?: string }): JSX.Element {
	return (
		<span
			className={cn(
				'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium leading-4',
				STYLES[category] ?? STYLES.other,
				className,
			)}
		>
			{CATEGORY_LABELS[category] ?? category}
		</span>
	);
}
