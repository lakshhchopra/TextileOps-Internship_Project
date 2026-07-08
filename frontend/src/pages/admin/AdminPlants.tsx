import { useQuery } from '@tanstack/react-query';
import { Factory } from 'lucide-react';
import { api } from '@/lib/api';
import { DataTable } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { formatDate, formatNumber } from '@/lib/utils';

export default function AdminPlants() {
  const { data } = useQuery({ queryKey: ['admin-plants'], queryFn: async () => (await api.get('/admin/plants')).data });

  return (
    <div>
      <div className="mb-4 flex items-center gap-2"><Factory className="h-5 w-5 text-brand-600" /><h1 className="text-xl font-bold text-slate-900 dark:text-white">Plants</h1></div>
      {data && (
        <DataTable
          rows={data}
          columns={[
            { key: 'name', header: 'Plant', render: (r: any) => <span className="font-medium">{r.name}</span> },
            { key: 'location', header: 'Location', render: (r: any) => r.location },
            { key: 'capacity', header: 'Capacity (sq ft)', align: 'right', render: (r: any) => formatNumber(r.capacitySqFt, 0) },
            { key: 'lines', header: 'Lines', align: 'right', render: (r: any) => r._count.productionLines },
            { key: 'machines', header: 'Machines', align: 'right', render: (r: any) => r._count.machines },
            { key: 'employees', header: 'Employees', align: 'right', render: (r: any) => r._count.employees },
            { key: 'commissioned', header: 'Commissioned', render: (r: any) => formatDate(r.commissionedDate) },
            { key: 'status', header: 'Status', render: (r: any) => <Badge variant="success">{r.status}</Badge> },
          ]}
        />
      )}
    </div>
  );
}
