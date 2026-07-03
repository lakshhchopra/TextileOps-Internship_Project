import { ShieldCheck, AlertOctagon, PackageCheck, PackageX } from 'lucide-react';
import { useDomainQuery } from '@/hooks/useDomainQuery';
import { StatCard } from '@/components/StatCard';
import { FilterBar } from '@/components/FilterBar';
import { TrendLineChart } from '@/components/charts/TrendLineChart';
import { BarBreakdownChart } from '@/components/charts/BarBreakdownChart';
import { ChartSkeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { formatCompact, formatPct, titleCase } from '@/lib/utils';

export default function Quality() {
  const { data, isLoading } = useDomainQuery('quality-overview', '/quality');

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Quality</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Rejection rate, first pass yield, and defect root causes.</p>
      <FilterBar />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">{Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">
          <StatCard label="Rejection Rate" value={data.kpis.rejectionRatePct} format={(n) => formatPct(n)} icon={AlertOctagon} accent="text-rose-600" />
          <StatCard label="First Pass Yield" value={data.kpis.firstPassYieldPct} format={(n) => formatPct(n)} icon={ShieldCheck} accent="text-emerald-600" />
          <StatCard label="Total Inspected" value={data.kpis.totalInspected} format={formatCompact} icon={PackageCheck} />
          <StatCard label="Total Defects" value={data.kpis.totalDefects} format={formatCompact} icon={PackageX} accent="text-rose-600" />
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">{Array.from({ length: 3 }).map((_, i) => <ChartSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <TrendLineChart title="Rejection Rate Trend" data={data.trend} series={[{ key: 'rejectionRatePct', label: 'Rejection %' }]} />
          <BarBreakdownChart title="Defect Distribution" data={data.defectDistribution.map((d: any) => ({ ...d, category: titleCase(d.category) }))} dataKey="qty" nameKey="category" />
          <BarBreakdownChart title="Rejection Rate by Product Category" data={data.byProduct} dataKey="rejectionRatePct" nameKey="subCategory" valueFormatter={(n) => formatPct(n)} />
        </div>
      )}
    </div>
  );
}
