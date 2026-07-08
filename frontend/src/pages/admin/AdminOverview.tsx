import { useQuery } from '@tanstack/react-query';
import { ShieldAlert, Factory, Cpu, Package2 } from 'lucide-react';
import { api } from '@/lib/api';
import { StatCard } from '@/components/StatCard';
import { DataTable } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { formatNumber } from '@/lib/utils';

export default function AdminOverview() {
  const { data: plants } = useQuery({ queryKey: ['admin-plants'], queryFn: async () => (await api.get('/admin/plants')).data });
  const { data: sources } = useQuery({ queryKey: ['admin-data-sources'], queryFn: async () => (await api.get('/admin/data-sources')).data });

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <ShieldAlert className="h-5 w-5 text-brand-600" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Admin Overview</h1>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">
        <StatCard label="Plants" value={plants?.length ?? 0} icon={Factory} />
        <StatCard label="Production Lines" value={plants?.reduce((s: number, p: any) => s + p._count.productionLines, 0) ?? 0} icon={Cpu} />
        <StatCard label="Machines" value={plants?.reduce((s: number, p: any) => s + p._count.machines, 0) ?? 0} icon={Cpu} />
        <StatCard label="Employees" value={plants?.reduce((s: number, p: any) => s + p._count.employees, 0) ?? 0} icon={Package2} />
      </div>

      {sources && (
        <DataTable
          title="Data Sources"
          rows={sources}
          columns={[
            { key: 'source', header: 'Source', render: (r: any) => <span className="font-medium">{r.source}</span> },
            { key: 'desc', header: 'Description', render: (r: any) => <span className="text-xs text-slate-500">{r.description}</span> },
            { key: 'status', header: 'Status', render: (r: any) => <Badge variant={r.status.includes('CONNECTED') ? 'success' : r.status === 'NOT CONFIGURED' ? 'default' : 'info'}>{r.status}</Badge> },
            { key: 'count', header: 'Records', align: 'right', render: (r: any) => formatNumber(r.recordCount, 0) },
          ]}
        />
      )}
    </div>
  );
}
