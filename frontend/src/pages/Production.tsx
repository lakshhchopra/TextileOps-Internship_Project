import { Factory, Gauge, Percent, Target } from 'lucide-react';
import { useDomainQuery } from '@/hooks/useDomainQuery';
import { StatCard } from '@/components/StatCard';
import { FilterBar } from '@/components/FilterBar';
import { TrendLineChart } from '@/components/charts/TrendLineChart';
import { BarBreakdownChart } from '@/components/charts/BarBreakdownChart';
import { ChartSkeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { formatCompact, formatPct } from '@/lib/utils';

export default function Production() {
  const { data, isLoading } = useDomainQuery('production-overview', '/production');

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Production</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Output, planned-vs-actual achievement, and line performance.</p>
      <FilterBar />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">{Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">
          <StatCard label="Total Production" value={data.kpis.totalProduction} format={formatCompact} icon={Factory} />
          <StatCard label="Planned Production" value={data.kpis.plannedProduction} format={formatCompact} icon={Target} />
          <StatCard label="Achievement" value={data.kpis.achievementPct} format={(n) => formatPct(n)} icon={Percent} accent="text-emerald-600" />
          <StatCard label="Production / Hour" value={data.kpis.productionPerHour} format={(n) => formatCompact(n)} icon={Gauge} />
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">{Array.from({ length: 2 }).map((_, i) => <ChartSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <TrendLineChart title="Production vs Target" data={data.trend} series={[{ key: 'planned', label: 'Planned' }, { key: 'produced', label: 'Produced' }, { key: 'accepted', label: 'Accepted' }]} />
          <BarBreakdownChart title="Production by Line" data={data.byLine} dataKey="produced" nameKey="productionLine" valueFormatter={formatCompact} />
        </div>
      )}
    </div>
  );
}
