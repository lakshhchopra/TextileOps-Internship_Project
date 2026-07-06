import { Truck, Clock, Wallet, TriangleAlert } from 'lucide-react';
import { useDomainQuery } from '@/hooks/useDomainQuery';
import { StatCard } from '@/components/StatCard';
import { FilterBar } from '@/components/FilterBar';
import { DataTable } from '@/components/ui/DataTable';
import { ChartSkeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { formatCurrency, formatNumber, formatPct } from '@/lib/utils';

export default function SupplyChain() {
  const { data, isLoading } = useDomainQuery('supply-chain-overview', '/supply-chain');

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Supply Chain</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Supplier performance, lead time, and procurement spend.</p>
      <FilterBar />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">{Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">
          <StatCard label="Purchase Orders" value={data.kpis.totalPurchaseOrders} format={(n) => formatNumber(n, 0)} icon={Truck} />
          <StatCard label="On-Time Delivery" value={data.kpis.onTimeDeliveryPct} format={(n) => formatPct(n)} icon={Clock} accent="text-emerald-600" />
          <StatCard label="Delayed Orders" value={data.kpis.delayedOrders} format={(n) => formatNumber(n, 0)} icon={TriangleAlert} accent="text-amber-600" />
          <StatCard label="Procurement Spend" value={data.kpis.totalProcurementSpend} format={formatCurrency} icon={Wallet} />
        </div>
      )}

      {isLoading ? <ChartSkeleton height={420} /> : data && (
        <DataTable
          title="Top Suppliers by Spend"
          rows={data.topSuppliers}
          columns={[
            { key: 'name', header: 'Supplier', render: (r: any) => <span className="font-medium">{r.name}</span> },
            { key: 'orders', header: 'Orders', align: 'right', render: (r: any) => formatNumber(r.orders, 0) },
            { key: 'spend', header: 'Spend', align: 'right', render: (r: any) => formatCurrency(r.spend) },
            { key: 'otd', header: 'On-Time %', align: 'right', render: (r: any) => formatPct(r.onTimeDeliveryPct) },
            { key: 'quality', header: 'Quality Score', align: 'right', render: (r: any) => formatPct(r.qualityScorePct) },
          ]}
        />
      )}
    </div>
  );
}
