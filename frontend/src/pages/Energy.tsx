import { Zap, Wallet, Gauge } from 'lucide-react';
import { useDomainQuery } from '@/hooks/useDomainQuery';
import { StatCard } from '@/components/StatCard';
import { FilterBar } from '@/components/FilterBar';
import { TrendLineChart } from '@/components/charts/TrendLineChart';
import { BarBreakdownChart } from '@/components/charts/BarBreakdownChart';
import { ChartSkeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { formatCompact, formatCurrency, titleCase } from '@/lib/utils';

export default function Energy() {
  const { data, isLoading } = useDomainQuery('energy-overview', '/energy');

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Energy</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Utility consumption, cost, and energy per unit produced.</p>
      <FilterBar />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 mb-6">{Array.from({ length: 3 }).map((_, i) => <StatCardSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 mb-6">
          <StatCard label="Total Consumption" value={data.kpis.totalConsumption} format={formatCompact} icon={Zap} />
          <StatCard label="Total Cost" value={data.kpis.totalCost} format={formatCurrency} icon={Wallet} />
          <StatCard label="Energy / Unit Output" value={data.kpis.energyPerUnit} format={(n) => n.toFixed(2)} icon={Gauge} />
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">{Array.from({ length: 2 }).map((_, i) => <ChartSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <TrendLineChart title="Energy Consumption Trend" data={data.trend} series={[{ key: 'consumption', label: 'Consumption' }]} />
          <BarBreakdownChart title="Consumption by Utility" data={data.byUtility.map((d: any) => ({ ...d, utilityType: titleCase(d.utilityType) }))} dataKey="consumption" nameKey="utilityType" valueFormatter={formatCompact} />
        </div>
      )}
    </div>
  );
}
