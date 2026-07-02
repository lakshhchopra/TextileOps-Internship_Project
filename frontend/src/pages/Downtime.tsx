import { Clock, Activity, Gauge, ListChecks } from 'lucide-react';
import { useDomainQuery } from '@/hooks/useDomainQuery';
import { StatCard } from '@/components/StatCard';
import { FilterBar } from '@/components/FilterBar';
import { TrendLineChart } from '@/components/charts/TrendLineChart';
import { BarBreakdownChart } from '@/components/charts/BarBreakdownChart';
import { ChartSkeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { formatNumber, formatPct, titleCase } from '@/lib/utils';

export default function Downtime() {
  const { data, isLoading } = useDomainQuery('downtime-overview', '/downtime');

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Downtime</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Lost hours, availability, MTBF/MTTR, and root causes.</p>
      <FilterBar />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5 mb-6">{Array.from({ length: 5 }).map((_, i) => <StatCardSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5 mb-6">
          <StatCard label="Total Downtime" value={data.kpis.totalDowntimeHours} format={(n) => `${formatNumber(n)}h`} icon={Clock} accent="text-rose-600" />
          <StatCard label="Availability" value={data.kpis.availabilityPct} format={(n) => formatPct(n)} icon={Gauge} accent="text-emerald-600" />
          <StatCard label="MTBF" value={data.kpis.mtbfHours} format={(n) => `${formatNumber(n)}h`} icon={Activity} />
          <StatCard label="MTTR" value={data.kpis.mttrHours} format={(n) => `${formatNumber(n)}h`} icon={Activity} />
          <StatCard label="Events" value={data.kpis.eventCount} format={(n) => formatNumber(n, 0)} icon={ListChecks} />
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">{Array.from({ length: 2 }).map((_, i) => <ChartSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <TrendLineChart title="Downtime Trend" data={data.trend} series={[{ key: 'downtimeHours', label: 'Downtime (hrs)' }]} />
          <BarBreakdownChart title="Downtime by Reason" data={data.byReason.map((d: any) => ({ ...d, reason: titleCase(d.reason) }))} dataKey="hours" nameKey="reason" />
        </div>
      )}
    </div>
  );
}
