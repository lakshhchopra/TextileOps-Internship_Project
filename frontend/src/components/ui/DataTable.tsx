import { Card, CardTitle } from './Card';
import { cn } from '@/lib/utils';

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  align?: 'left' | 'right' | 'center';
}

interface DataTableProps<T> {
  title?: string;
  columns: Column<T>[];
  rows: T[];
  emptyLabel?: string;
}

export function DataTable<T extends { id?: string | number }>({ title, columns, rows, emptyLabel = 'No records in the selected range.' }: DataTableProps<T>) {
  return (
    <Card className="overflow-hidden p-0">
      {title && <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800"><CardTitle>{title}</CardTitle></div>}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
              {columns.map((c) => (
                <th key={c.key} className={cn('px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400', c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left')}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={columns.length} className="px-4 py-8 text-center text-sm text-slate-400">{emptyLabel}</td></tr>
            )}
            {rows.map((row, i) => (
              <tr key={row.id ?? i} className="border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40">
                {columns.map((c) => (
                  <td key={c.key} className={cn('px-4 py-2.5 text-slate-700 dark:text-slate-300', c.align === 'right' ? 'text-right tabular-nums' : c.align === 'center' ? 'text-center' : 'text-left')}>
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
