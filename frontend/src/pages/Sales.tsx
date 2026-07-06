import { ShoppingCart, IndianRupee, Percent } from 'lucide-react';
import { useDomainQuery } from '@/hooks/useDomainQuery';
import { StatCard } from '@/components/StatCard';
import { FilterBar } from '@/components/FilterBar';
import { TrendLineChart } from '@/components/charts/TrendLineChart';
import { BarBreakdownChart } from '@/components/charts/BarBreakdownChart';
import { DonutChart } from '@/components/charts/DonutChart';
import { DataTable } from '@/components/ui/DataTable';
import { ChartSkeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { formatCompact, formatCurrency, formatNumber, formatPct, titleCase } from '@/lib/utils';

export default function Sales() {
  const { data, isLoading } = useDomainQuery('sales-overview', '/sales');

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Sales</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Revenue, margin, regional performance, and top products.</p>
      <FilterBar />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">{Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">
          <StatCard label="Total Revenue" value={data.kpis.totalRevenue} format={formatCurrency} icon={IndianRupee} />
          <StatCard label="Total Orders" value={data.kpis.totalOrders} format={(n) => formatNumber(n, 0)} icon={ShoppingCart} />
          <StatCard label="Avg Order Value" value={data.kpis.averageOrderValue} format={formatCurrency} icon={IndianRupee} />
          <StatCard label="Gross Margin" value={data.kpis.grossMarginPct} format={(n) => formatPct(n)} icon={Percent} accent="text-emerald-600" />
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2 mb-4">{Array.from({ length: 2 }).map((_, i) => <ChartSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid gap-4 lg:grid-cols-2 mb-4">
          <TrendLineChart title="Revenue Trend" data={data.trend} series={[{ key: 'revenue', label: 'Revenue' }, { key: 'cost', label: 'Cost' }]} />
          <DonutChart title="Revenue by Customer Segment" data={data.bySegment.map((d: any) => ({ ...d, segment: titleCase(d.segment) }))} dataKey="revenue" nameKey="segment" valueFormatter={formatCurrency} />
        </div>
      )}

      {!isLoading && data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <BarBreakdownChart title="Revenue by Region" data={data.byRegion.slice(0, 10)} dataKey="revenue" nameKey="region" valueFormatter={formatCurrency} />
          <DataTable
            title="Top Products by Revenue"
            rows={data.topProducts}
            columns={[
              { key: 'product', header: 'Product', render: (r: any) => <span className="font-medium">{r.product}</span> },
              { key: 'sku', header: 'SKU', render: (r: any) => r.sku },
              { key: 'qty', header: 'Qty', align: 'right', render: (r: any) => formatCompact(r.quantity) },
              { key: 'rev', header: 'Revenue', align: 'right', render: (r: any) => formatCurrency(r.revenue) },
            ]}
          />
        </div>
      )}
    </div>
  );
}
