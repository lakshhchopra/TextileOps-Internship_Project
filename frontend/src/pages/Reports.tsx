import { FileText, Download } from 'lucide-react';
import { useState } from 'react';
import { useFilterStore } from '@/store/filterStore';
import { useAuthStore } from '@/store/authStore';
import { FilterBar } from '@/components/FilterBar';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useDomainQuery } from '@/hooks/useDomainQuery';
import { formatCompact, formatCurrency, formatPct } from '@/lib/utils';

export default function Reports() {
  const { preset, plantId } = useFilterStore();
  const [downloading, setDownloading] = useState<string | null>(null);
  const { data: exec, isLoading } = useDomainQuery('exec-report', '/reports/executive');

  async function download(type: 'executive' | 'operational') {
    setDownloading(type);
    const params = new URLSearchParams({ preset, format: 'csv', ...(plantId && { plantId }) });
    const token = useAuthStore.getState().token;
    const res = await fetch(`/api/reports/${type}?${params}`, { headers: { Authorization: `Bearer ${token}` } });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${type}-report.csv`; a.click();
    URL.revokeObjectURL(url);
    setDownloading(null);
  }

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Reports</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Executive and operational reports, generated from the live dataset.</p>
      <FilterBar />

      <div className="mb-5 flex gap-3">
        <Button variant="secondary" onClick={() => download('executive')} disabled={downloading !== null}>
          <Download className="h-4 w-4" /> {downloading === 'executive' ? 'Preparing…' : 'Export Executive CSV'}
        </Button>
        <Button variant="secondary" onClick={() => download('operational')} disabled={downloading !== null}>
          <Download className="h-4 w-4" /> {downloading === 'operational' ? 'Preparing…' : 'Export Operational CSV'}
        </Button>
      </div>

      {!isLoading && exec && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-1.5"><FileText className="h-4 w-4" /> Executive Report Preview</CardTitle></CardHeader>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">{exec.executiveSummary}</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-sm">
            <ReportStat label="Production" value={formatCompact(exec.kpis.production.value)} />
            <ReportStat label="Revenue" value={formatCurrency(exec.kpis.revenue.value)} />
            <ReportStat label="Cost" value={formatCurrency(exec.kpis.cost.value)} />
            <ReportStat label="Downtime" value={`${exec.kpis.downtime.value}h`} />
            <ReportStat label="Rejection Rate" value={formatPct(exec.quality.rejectionRatePct)} />
            <ReportStat label="MTBF" value={`${exec.downtime.mtbfHours}h`} />
            <ReportStat label="Maintenance Cost" value={formatCurrency(exec.maintenance.totalCost)} />
            <ReportStat label="Inventory Turnover" value={`${exec.inventory.inventoryTurnover}x`} />
          </div>
        </Card>
      )}
    </div>
  );
}

function ReportStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
      <div className="text-[10px] uppercase tracking-wide text-slate-400">{label}</div>
      <div className="font-bold text-slate-800 dark:text-slate-100">{value}</div>
    </div>
  );
}
