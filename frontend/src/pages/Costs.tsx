import { Wallet, IndianRupee } from 'lucide-react';
import { useDomainQuery } from '@/hooks/useDomainQuery';
import { StatCard } from '@/components/StatCard';
import { FilterBar } from '@/components/FilterBar';
import { TrendLineChart } from '@/components/charts/TrendLineChart';
import { DonutChart } from '@/components/charts/DonutChart';
import { ChartSkeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { formatCurrency, titleCase } from '@/lib/utils';

export default function Costs() {
  const { data, isLoading } = useDomainQuery('cost-overview', '/costs');

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Costs</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Total spend, cost per unit, and category breakdown.</p>
      <FilterBar />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 mb-6">{Array.from({ length: 2 }).map((_, i) => <StatCardSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 mb-6">
          <StatCard label="Total Cost" value={data.kpis.totalCost} format={formatCurrency} icon={Wallet} />
          <StatCard label="Cost per Unit" value={data.kpis.costPerUnit} format={formatCurrency} icon={IndianRupee} />
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">{Array.from({ length: 2 }).map((_, i) => <ChartSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <TrendLineChart title="Cost Trend" data={data.trend} series={[{ key: 'cost', label: 'Cost (INR)' }]} />
          <DonutChart title="Cost by Category" data={data.byCategory.map((d: any) => ({ ...d, category: titleCase(d.category) }))} dataKey="amount" nameKey="category" valueFormatter={formatCurrency} />
        </div>
      )}
    </div>
  );
}
