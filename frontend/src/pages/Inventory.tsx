import { Boxes, RefreshCw, CalendarClock, AlertTriangle } from 'lucide-react';
import { useDomainQuery } from '@/hooks/useDomainQuery';
import { StatCard } from '@/components/StatCard';
import { FilterBar } from '@/components/FilterBar';
import { DonutChart } from '@/components/charts/DonutChart';
import { DataTable } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { ChartSkeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { formatCurrency, formatNumber, titleCase } from '@/lib/utils';

export default function Inventory() {
  const { data, isLoading } = useDomainQuery('inventory-overview', '/inventory');

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Inventory</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Stock value, turnover, and stock-out risk by material.</p>
      <FilterBar />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">{Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">
          <StatCard label="Total Stock Value" value={data.kpis.totalStockValue} format={formatCurrency} icon={Boxes} />
          <StatCard label="Inventory Turnover" value={data.kpis.inventoryTurnover} format={(n) => `${n.toFixed(1)}x`} icon={RefreshCw} />
          <StatCard label="Days of Inventory" value={data.kpis.daysOfInventory} format={(n) => `${formatNumber(n, 0)}d`} icon={CalendarClock} />
          <StatCard label="Stock-Out Risk Items" value={data.kpis.stockOutRiskItems} format={(n) => formatNumber(n, 0)} icon={AlertTriangle} accent="text-amber-600" />
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">{Array.from({ length: 2 }).map((_, i) => <ChartSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <DonutChart title="Stock Value by Category" data={data.byCategory.map((d: any) => ({ ...d, itemType: titleCase(d.itemType) }))} dataKey="value" nameKey="itemType" valueFormatter={formatCurrency} />
          <DataTable
            title="Materials Below Reorder Point"
            rows={data.lowStock}
            columns={[
              { key: 'material', header: 'Material', render: (r: any) => r.material },
              { key: 'stock', header: 'Current Stock', align: 'right', render: (r: any) => formatNumber(r.currentStock, 0) },
              { key: 'reorder', header: 'Reorder Point', align: 'right', render: (r: any) => formatNumber(r.reorderPoint, 0) },
              { key: 'status', header: 'Status', render: (r: any) => <Badge variant={r.currentStock < r.reorderPoint * 0.3 ? 'critical' : 'warning'}>{r.currentStock < r.reorderPoint * 0.3 ? 'Critical' : 'Low'}</Badge> },
            ]}
          />
        </div>
      )}
    </div>
  );
}
