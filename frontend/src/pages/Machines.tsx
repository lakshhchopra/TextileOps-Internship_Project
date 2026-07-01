import { Cpu, HeartPulse, Gauge, AlertTriangle, Wrench } from 'lucide-react';
import { useDomainQuery } from '@/hooks/useDomainQuery';
import { StatCard } from '@/components/StatCard';
import { FilterBar } from '@/components/FilterBar';
import { DataTable } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { ChartSkeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { formatCurrency, formatNumber, formatPct, titleCase } from '@/lib/utils';

export default function Machines() {
  const { data, isLoading } = useDomainQuery('machine-overview', '/machines');

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Machines</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Health, availability, and maintenance posture across the fleet.</p>
      <FilterBar />

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5 mb-6">{Array.from({ length: 5 }).map((_, i) => <StatCardSkeleton key={i} />)}</div>
      ) : data && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5 mb-6">
          <StatCard label="Machines" value={data.kpis.machineCount} format={(n) => formatNumber(n, 0)} icon={Cpu} />
          <StatCard label="Avg Health Score" value={data.kpis.avgHealthScore} format={(n) => formatPct(n)} icon={HeartPulse} accent="text-emerald-600" />
          <StatCard label="Avg Availability" value={data.kpis.avgAvailabilityPct} format={(n) => formatPct(n)} icon={Gauge} />
          <StatCard label="Anomaly Events" value={data.kpis.anomalyEvents} format={(n) => formatNumber(n, 0)} icon={AlertTriangle} accent="text-amber-600" />
          <StatCard label="Maintenance Cost" value={data.kpis.maintenanceCost} format={formatCurrency} icon={Wrench} />
        </div>
      )}

      {isLoading ? <ChartSkeleton height={420} /> : data && (
        <DataTable
          title="Machines by Health Score (lowest first — highest risk)"
          rows={data.machines.slice(0, 30)}
          columns={[
            { key: 'machineCode', header: 'Machine', render: (r: any) => <span className="font-medium text-slate-800 dark:text-slate-200">{r.machineCode}</span> },
            { key: 'type', header: 'Type', render: (r: any) => titleCase(r.machineType) },
            { key: 'line', header: 'Line', render: (r: any) => r.productionLine },
            { key: 'health', header: 'Health', align: 'right', render: (r: any) => <Badge variant={r.healthScore < 55 ? 'critical' : r.healthScore < 75 ? 'warning' : 'success'}>{formatPct(r.healthScore)}</Badge> },
            { key: 'avail', header: 'Availability', align: 'right', render: (r: any) => formatPct(r.availabilityPct) },
            { key: 'events', header: 'Downtime Events', align: 'right', render: (r: any) => formatNumber(r.downtimeEvents, 0) },
            { key: 'status', header: 'Status', render: (r: any) => <Badge variant={r.status === 'RUNNING' ? 'success' : 'default'}>{titleCase(r.status)}</Badge> },
          ]}
        />
      )}
    </div>
  );
}
