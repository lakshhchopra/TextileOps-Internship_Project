import { Wrench, ShieldCheck, Wallet, Clock } from 'lucide-react';
import { useDomainQuery } from '@/hooks/useDomainQuery';
import { StatCard } from '@/components/StatCard';
import { FilterBar } from '@/components/FilterBar';
import { TrendLineChart } from '@/components/charts/TrendLineChart';
import { ChartSkeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { formatCurrency, formatNumber, formatPct } from '@/lib/utils';

export default function Maintenance() {
  const { data, isLoading } = useDomainQuery('maintenance-overview', '/maintenance');

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Maintenance</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Preventive vs corrective maintenance mix and cost.</p>
      <FilterBar />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">{Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">
          <StatCard label="Total Events" value={data.kpis.totalEvents} format={(n) => formatNumber(n, 0)} icon={Wrench} />
          <StatCard label="Preventive %" value={data.kpis.preventiveMaintenancePct} format={(n) => formatPct(n)} icon={ShieldCheck} accent="text-emerald-600" />
          <StatCard label="Total Cost" value={data.kpis.totalCost} format={formatCurrency} icon={Wallet} />
          <StatCard label="Avg Downtime / Event" value={data.kpis.avgDowntimeHours} format={(n) => `${formatNumber(n)}h`} icon={Clock} />
        </div>
      )}

      {isLoading ? <ChartSkeleton /> : data && (
        <TrendLineChart title="Maintenance Cost Trend" data={data.trend} series={[{ key: 'cost', label: 'Cost (INR)' }, { key: 'events', label: 'Events' }]} />
      )}
    </div>
  );
}
