import { useQuery } from '@tanstack/react-query';
import { Cpu } from 'lucide-react';
import { api } from '@/lib/api';
import { DataTable } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { formatDate, titleCase } from '@/lib/utils';

export default function AdminMachines() {
  const { data } = useQuery({ queryKey: ['admin-machines'], queryFn: async () => (await api.get('/admin/machines', { params: { pageSize: 100 } })).data });

  return (
    <div>
      <div className="mb-4 flex items-center gap-2"><Cpu className="h-5 w-5 text-brand-600" /><h1 className="text-xl font-bold text-slate-900 dark:text-white">Machines</h1></div>
      {data && (
        <DataTable
          rows={data.data}
          columns={[
            { key: 'code', header: 'Code', render: (r: any) => <span className="font-medium">{r.machineCode}</span> },
            { key: 'type', header: 'Type', render: (r: any) => titleCase(r.machineType) },
            { key: 'plant', header: 'Plant', render: (r: any) => r.plant.name },
            { key: 'line', header: 'Line', render: (r: any) => r.productionLine.name },
            { key: 'manufacturer', header: 'Manufacturer', render: (r: any) => r.manufacturer },
            { key: 'installed', header: 'Installed', render: (r: any) => formatDate(r.installationDate) },
            { key: 'status', header: 'Status', render: (r: any) => <Badge variant={r.status === 'RUNNING' ? 'success' : 'default'}>{titleCase(r.status)}</Badge> },
          ]}
        />
      )}
    </div>
  );
}
