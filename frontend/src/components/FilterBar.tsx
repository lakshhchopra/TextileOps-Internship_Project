import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { PRESET_OPTIONS, useFilterStore } from '@/store/filterStore';
import { cn } from '@/lib/utils';

export function FilterBar() {
  const { preset, plantId, setPreset, setPlantId } = useFilterStore();
  const { data: plants } = useQuery({
    queryKey: ['admin-plants'],
    queryFn: async () => (await api.get('/admin/plants')).data,
    staleTime: 5 * 60_000,
  });

  return (
    <div className="mb-5 flex flex-wrap items-center gap-3">
      <div className="flex rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        {PRESET_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setPreset(opt.value)}
            className={cn(
              'rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
              preset === opt.value ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <select
        value={plantId ?? ''}
        onChange={(e) => setPlantId(e.target.value || undefined)}
        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
      >
        <option value="">All Plants</option>
        {plants?.map((p: any) => (
          <option key={p.id} value={p.id}>{p.name}</option>
        ))}
      </select>
    </div>
  );
}
