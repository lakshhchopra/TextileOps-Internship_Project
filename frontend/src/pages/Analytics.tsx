import { Link } from 'react-router-dom';
import { BarChart3, ArrowRight } from 'lucide-react';
import { FilterBar } from '@/components/FilterBar';
import { Card } from '@/components/ui/Card';
import { useDomainQuery } from '@/hooks/useDomainQuery';
import { formatCurrency, formatPct } from '@/lib/utils';

const SECTIONS = [
  { to: '/production', label: 'Production', metric: (d: any) => formatPct(d?.production?.kpis?.achievementPct), sub: 'Achievement' },
  { to: '/quality', label: 'Quality', metric: (d: any) => formatPct(d?.quality?.kpis?.rejectionRatePct), sub: 'Rejection Rate' },
  { to: '/downtime', label: 'Downtime', metric: (d: any) => formatPct(d?.downtime?.kpis?.availabilityPct), sub: 'Availability' },
  { to: '/machines', label: 'Machines', metric: (d: any) => formatPct(d?.machines?.kpis?.avgHealthScore), sub: 'Avg Health' },
  { to: '/maintenance', label: 'Maintenance', metric: (d: any) => formatCurrency(d?.maintenance?.kpis?.totalCost), sub: 'Total Cost' },
  { to: '/costs', label: 'Costs', metric: (d: any) => formatCurrency(d?.costs?.kpis?.totalCost), sub: 'Total Cost' },
  { to: '/sales', label: 'Sales', metric: (d: any) => formatCurrency(d?.sales?.kpis?.totalRevenue), sub: 'Revenue' },
  { to: '/inventory', label: 'Inventory', metric: (d: any) => `${d?.inventory?.kpis?.inventoryTurnover?.toFixed(1) ?? '—'}x`, sub: 'Turnover' },
  { to: '/supply-chain', label: 'Supply Chain', metric: (d: any) => formatPct(d?.supplyChain?.kpis?.onTimeDeliveryPct), sub: 'On-Time Delivery' },
];

export default function Analytics() {
  const production = useDomainQuery('production-overview', '/production');
  const quality = useDomainQuery('quality-overview', '/quality');
  const downtime = useDomainQuery('downtime-overview', '/downtime');
  const machines = useDomainQuery('machine-overview', '/machines');
  const maintenance = useDomainQuery('maintenance-overview', '/maintenance');
  const costs = useDomainQuery('cost-overview', '/costs');
  const sales = useDomainQuery('sales-overview', '/sales');
  const inventory = useDomainQuery('inventory-overview', '/inventory');
  const supplyChain = useDomainQuery('supply-chain-overview', '/supply-chain');

  const combined = {
    production: production.data, quality: quality.data, downtime: downtime.data, machines: machines.data,
    maintenance: maintenance.data, costs: costs.data, sales: sales.data, inventory: inventory.data, supplyChain: supplyChain.data,
  };

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-brand-600" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Analytics</h1>
      </div>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Cross-domain snapshot for the selected period — drill into any area for full charts, tables and filters.</p>
      <FilterBar />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {SECTIONS.map((s) => (
          <Link key={s.to} to={s.to}>
            <Card className="h-full transition-shadow hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{s.label}</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{s.metric(combined)}</div>
              <div className="text-xs text-slate-400">{s.sub}</div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
