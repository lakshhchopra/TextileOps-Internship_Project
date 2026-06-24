import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useEffect } from 'react';
import { LucideIcon, TrendingDown, TrendingUp } from 'lucide-react';
import { Card } from './ui/Card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: number;
  format?: (n: number) => string;
  growthPct?: number;
  growthIsGood?: 'up' | 'down'; // whether a positive growth number is good news
  icon?: LucideIcon;
  suffix?: string;
  accent?: string;
}

// Maps the handful of accent text-color classes used across pages to a
// matching soft icon-circle background, in both themes.
const ACCENT_CIRCLE: Record<string, string> = {
  'text-brand-600': 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400',
  'text-emerald-600': 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
  'text-amber-600': 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
  'text-rose-600': 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400',
};

function AnimatedNumber({ value, format }: { value: number; format: (n: number) => string }) {
  const motionVal = useMotionValue(0);
  const rounded = useTransform(motionVal, (v) => format(v));

  useEffect(() => {
    const controls = animate(motionVal, value, { duration: 0.9, ease: [0.16, 1, 0.3, 1] });
    return controls.stop;
  }, [value, motionVal]);

  return <motion.span>{rounded}</motion.span>;
}

export function StatCard({ label, value, format = (n) => n.toLocaleString('en-IN'), growthPct, growthIsGood = 'up', icon: Icon, accent = 'text-brand-600' }: StatCardProps) {
  const isPositive = growthPct !== undefined && growthPct >= 0;
  const isGoodTrend = growthPct !== undefined && (growthIsGood === 'up' ? isPositive : !isPositive);
  const circleClass = ACCENT_CIRCLE[accent] ?? ACCENT_CIRCLE['text-brand-600'];

  return (
    <Card className="card-interactive relative overflow-hidden">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</span>
        {Icon && (
          <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full', circleClass)}>
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <div className="mt-3 font-display text-[1.65rem] font-bold leading-none tabular-nums text-slate-900 dark:text-white">
        <AnimatedNumber value={value} format={format} />
      </div>
      {growthPct !== undefined && (
        <div className={cn(
          'mt-3 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
          isGoodTrend ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400',
        )}>
          {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          <span>{Math.abs(growthPct).toFixed(1)}%</span>
          <span className="font-normal opacity-70">vs prior</span>
        </div>
      )}
    </Card>
  );
}
