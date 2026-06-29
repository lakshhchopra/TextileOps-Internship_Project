import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useListQuery } from '@/hooks/useDomainQuery';
import { api } from '@/lib/api';
import { StatCard } from '@/components/StatCard';
import { DataTable } from '@/components/ui/DataTable';
import { Badge, severityVariant } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ChartSkeleton } from '@/components/ui/Skeleton';
import { formatDate, titleCase } from '@/lib/utils';
import { useAuthStore, hasAtLeastRole } from '@/store/authStore';

export default function Alerts() {
  const [status, setStatus] = useState<string>('OPEN');
  const { data: summary } = useListQuery('alert-summary', '/alerts/summary');
  const { data, isLoading } = useListQuery('alerts', '/alerts', { status: status || undefined, pageSize: 50 });
  const qc = useQueryClient();
  const canResolve = hasAtLeastRole(useAuthStore((s) => s.user?.role), 'MANAGER');

  async function resolve(id: string, newStatus: 'ACKNOWLEDGED' | 'RESOLVED') {
    await api.patch(`/alerts/${id}`, { status: newStatus });
    qc.invalidateQueries({ queryKey: ['alerts'] });
    qc.invalidateQueries({ queryKey: ['alert-summary'] });
  }

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Alerts</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Algorithmically generated alerts from production, quality, machine and inventory anomalies.</p>

      {summary && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">
          <StatCard label="Open" value={summary.open} icon={Bell} accent="text-amber-600" />
          <StatCard label="Acknowledged" value={summary.acknowledged} icon={ShieldAlert} />
          <StatCard label="Resolved" value={summary.resolved} icon={CheckCircle2} accent="text-emerald-600" />
          <StatCard label="Critical (active)" value={summary.critical} icon={Bell} accent="text-rose-600" />
        </div>
      )}

      <div className="mb-4 flex gap-2">
        {['OPEN', 'ACKNOWLEDGED', 'RESOLVED', ''].map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${status === s ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {isLoading ? <ChartSkeleton height={420} /> : data && (
        <DataTable
          rows={data.data}
          columns={[
            { key: 'severity', header: 'Severity', render: (r: any) => <Badge variant={severityVariant(r.severity)}>{r.severity}</Badge> },
            { key: 'type', header: 'Type', render: (r: any) => titleCase(r.type) },
            { key: 'title', header: 'Alert', render: (r: any) => <div><div className="font-medium text-slate-800 dark:text-slate-200">{r.title}</div><div className="text-xs text-slate-400 line-clamp-1">{r.message}</div></div> },
            { key: 'date', header: 'Created', render: (r: any) => formatDate(r.createdAt) },
            { key: 'status', header: 'Status', render: (r: any) => <Badge variant={r.status === 'RESOLVED' ? 'success' : r.status === 'ACKNOWLEDGED' ? 'info' : 'warning'}>{r.status}</Badge> },
            ...(canResolve ? [{
              key: 'actions', header: 'Actions', align: 'right' as const, render: (r: any) => r.status !== 'RESOLVED' ? (
                <div className="flex justify-end gap-1.5">
                  {r.status === 'OPEN' && <Button size="sm" variant="secondary" onClick={() => resolve(r.id, 'ACKNOWLEDGED')}>Ack</Button>}
                  <Button size="sm" onClick={() => resolve(r.id, 'RESOLVED')}>Resolve</Button>
                </div>
              ) : <span className="text-xs text-slate-400">—</span>,
            }] : []),
          ]}
        />
      )}
    </div>
  );
}
