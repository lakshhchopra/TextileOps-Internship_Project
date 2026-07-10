import { useQuery } from '@tanstack/react-query';
import { Database } from 'lucide-react';
import { api } from '@/lib/api';
import { DataTable } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { formatNumber } from '@/lib/utils';

export default function AdminDataSources() {
  const { data } = useQuery({ queryKey: ['admin-data-sources'], queryFn: async () => (await api.get('/admin/data-sources')).data });

  return (
    <div>
      <div className="mb-4 flex items-center gap-2"><Database className="h-5 w-5 text-brand-600" /><h1 className="text-xl font-bold text-slate-900 dark:text-white">Data Sources</h1></div>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Conceptual ingestion architecture (ERP / MES / Manual / IoT / External), populated from the synthetic generator in this demo rather than live connectors.</p>
      {data && (
        <DataTable
          rows={data}
          columns={[
            { key: 'source', header: 'Source', render: (r: any) => <span className="font-medium">{r.source}</span> },
            { key: 'desc', header: 'Description', render: (r: any) => r.description },
            { key: 'status', header: 'Status', render: (r: any) => <Badge variant={r.status.includes('CONNECTED') ? 'success' : r.status === 'NOT CONFIGURED' ? 'default' : 'info'}>{r.status}</Badge> },
            { key: 'count', header: 'Records', align: 'right', render: (r: any) => formatNumber(r.recordCount, 0) },
          ]}
        />
      )}
    </div>
  );
}
