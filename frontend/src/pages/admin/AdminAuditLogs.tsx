import { useQuery } from '@tanstack/react-query';
import { FileText } from 'lucide-react';
import { api } from '@/lib/api';
import { DataTable } from '@/components/ui/DataTable';
import { formatDate } from '@/lib/utils';

export default function AdminAuditLogs() {
  const { data } = useQuery({ queryKey: ['admin-audit-logs'], queryFn: async () => (await api.get('/admin/audit-logs', { params: { pageSize: 100 } })).data });

  return (
    <div>
      <div className="mb-4 flex items-center gap-2"><FileText className="h-5 w-5 text-brand-600" /><h1 className="text-xl font-bold text-slate-900 dark:text-white">Audit Logs</h1></div>
      {data && (
        <DataTable
          rows={data.data}
          columns={[
            { key: 'user', header: 'User', render: (r: any) => r.user?.fullName ?? 'System' },
            { key: 'action', header: 'Action', render: (r: any) => r.action },
            { key: 'entity', header: 'Entity', render: (r: any) => r.entityType ?? '—' },
            { key: 'date', header: 'When', render: (r: any) => formatDate(r.createdAt) },
          ]}
        />
      )}
    </div>
  );
}
