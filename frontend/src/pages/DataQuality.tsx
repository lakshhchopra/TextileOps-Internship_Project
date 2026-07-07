import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Database } from 'lucide-react';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { ChartSkeleton } from '@/components/ui/Skeleton';
import { formatPct } from '@/lib/utils';

export default function DataQuality() {
  const { data, isLoading } = useQuery({ queryKey: ['data-quality'], queryFn: async () => (await api.get('/data-quality')).data });

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <Database className="h-5 w-5 text-brand-600" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Data Quality</h1>
      </div>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Computed from live row-level checks across the operational tables — not a fixed number.</p>

      {isLoading && <ChartSkeleton height={400} />}

      {data && (
        <>
          <Card className="mb-5 bg-gradient-to-br from-emerald-600 to-emerald-800 text-white border-0 text-center py-10">
            <div className="text-5xl font-bold">{formatPct(data.overallScorePct, 1)}</div>
            <div className="mt-2 text-sm text-emerald-100">Overall Data Quality Score</div>
          </Card>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.dimensions.map((d: any) => (
              <Card key={d.dimension}>
                <CardHeader><CardTitle>{d.dimension}</CardTitle></CardHeader>
                <div className="mb-2 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-2 rounded-full bg-brand-600" style={{ width: `${Math.min(100, d.scorePct)}%` }} />
                </div>
                <div className="text-lg font-bold text-slate-800 dark:text-slate-100">{formatPct(d.scorePct)}</div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{d.detail}</p>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
