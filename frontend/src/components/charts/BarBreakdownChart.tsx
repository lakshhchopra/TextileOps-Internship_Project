import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts';
import { useChartChrome, seriesColor } from '@/lib/chartTheme';
import { Card, CardHeader, CardTitle } from '../ui/Card';

interface BarBreakdownChartProps {
  title: string;
  data: Array<Record<string, any>>;
  dataKey: string;
  nameKey: string;
  height?: number;
  layout?: 'horizontal' | 'vertical';
  valueFormatter?: (n: number) => string;
}

export function BarBreakdownChart({ title, data, dataKey, nameKey, height = 300, layout = 'vertical', valueFormatter }: BarBreakdownChartProps) {
  const chrome = useChartChrome();
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} layout={layout} margin={{ top: 4, right: 12, left: layout === 'vertical' ? 60 : 0, bottom: 0 }}>
          <CartesianGrid stroke={chrome.gridline} horizontal={layout !== 'vertical'} vertical={layout === 'vertical'} />
          {layout === 'vertical' ? (
            <>
              <XAxis type="number" stroke={chrome.mutedInk} fontSize={11} tickLine={false} axisLine={{ stroke: chrome.baseline }} />
              <YAxis type="category" dataKey={nameKey} stroke={chrome.mutedInk} fontSize={11} tickLine={false} axisLine={false} width={120} />
            </>
          ) : (
            <>
              <XAxis dataKey={nameKey} stroke={chrome.mutedInk} fontSize={11} tickLine={false} axisLine={{ stroke: chrome.baseline }} />
              <YAxis stroke={chrome.mutedInk} fontSize={11} tickLine={false} axisLine={false} />
            </>
          )}
          <Tooltip
            contentStyle={{ background: chrome.surface, border: `1px solid ${chrome.gridline}`, borderRadius: 8, fontSize: 12 }}
            formatter={(v: number) => (valueFormatter ? valueFormatter(v) : v.toLocaleString('en-IN'))}
          />
          <Bar dataKey={dataKey} radius={layout === 'vertical' ? [0, 4, 4, 0] : [4, 4, 0, 0]} maxBarSize={28}>
            {data.map((_, i) => <Cell key={i} fill={seriesColor(i)} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}
