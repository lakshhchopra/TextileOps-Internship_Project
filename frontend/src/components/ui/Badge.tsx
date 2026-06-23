import { cn } from '@/lib/utils';

const VARIANTS: Record<string, string> = {
  default: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  warning: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  critical: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  info: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
  brand: 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300',
};

export function Badge({ variant = 'default', className, children }: { variant?: keyof typeof VARIANTS; className?: string; children: React.ReactNode }) {
  return <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', VARIANTS[variant], className)}>{children}</span>;
}

export function severityVariant(severity: string | undefined): keyof typeof VARIANTS {
  switch (severity) {
    case 'CRITICAL': return 'critical';
    case 'WARNING': return 'warning';
    case 'INFO': return 'info';
    default: return 'default';
  }
}
