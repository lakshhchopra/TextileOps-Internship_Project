import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload, FileCheck2, FileX2 } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { DataTable } from '@/components/ui/DataTable';
import { formatDate } from '@/lib/utils';

const ENTITY_TYPES = ['production', 'quality', 'sales', 'inventory'];

export default function DataImport() {
  const [entityType, setEntityType] = useState('production');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const qc = useQueryClient();

  const { data: history } = useQuery({ queryKey: ['import-history'], queryFn: async () => (await api.get('/data-import/history')).data });

  async function upload() {
    if (!file) return;
    setLoading(true); setError(null); setPreview(null);
    const form = new FormData();
    form.append('file', file);
    form.append('entityType', entityType);
    try {
      const res = await api.post('/data-import/preview', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      setPreview(res.data);
      qc.invalidateQueries({ queryKey: ['import-history'] });
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <Upload className="h-5 w-5 text-brand-600" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Data Import</h1>
      </div>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Upload a CSV for schema detection, validation, duplicate and missing-value checks.</p>

      <Card className="mb-5">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">Entity Type</label>
            <select value={entityType} onChange={(e) => setEntityType(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
              {ENTITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">CSV File</label>
            <input type="file" accept=".csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm" />
          </div>
          <Button onClick={upload} disabled={!file || loading}>{loading ? 'Validating…' : 'Preview & Validate'}</Button>
        </div>
        {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-900/30 dark:text-rose-300">{error}</p>}
      </Card>

      {preview && (
        <Card className="mb-5">
          <CardHeader><CardTitle>Validation Result — {preview.fileName}</CardTitle></CardHeader>
          <div className="mb-4 flex gap-4 text-sm">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300"><FileCheck2 className="h-4 w-4 text-emerald-600" /> {preview.validRows} valid</span>
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300"><FileX2 className="h-4 w-4 text-rose-600" /> {preview.invalidRows} invalid</span>
            <span className="text-slate-400">of {preview.totalRows} total rows</span>
          </div>
          {preview.errors.length > 0 && (
            <div className="max-h-48 overflow-y-auto rounded-lg bg-rose-50 p-3 text-xs text-rose-700 dark:bg-rose-900/20 dark:text-rose-300 space-y-1">
              {preview.errors.map((e: any, i: number) => <div key={i}>Row {e.row}: {e.message}</div>)}
            </div>
          )}
        </Card>
      )}

      {history && (
        <DataTable
          title="Import History"
          rows={history}
          columns={[
            { key: 'file', header: 'File', render: (r: any) => r.fileName },
            { key: 'entity', header: 'Entity', render: (r: any) => r.entityType },
            { key: 'rows', header: 'Rows', align: 'right', render: (r: any) => `${r.validRows}/${r.totalRows}` },
            { key: 'status', header: 'Status', render: (r: any) => <Badge variant={r.status === 'FAILED' ? 'critical' : r.status === 'IMPORTED' ? 'success' : 'info'}>{r.status}</Badge> },
            { key: 'date', header: 'Date', render: (r: any) => formatDate(r.createdAt) },
          ]}
        />
      )}
    </div>
  );
}
