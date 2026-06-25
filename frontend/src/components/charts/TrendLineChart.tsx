import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { useChartChrome, seriesColor } from '@/lib/chartTheme';
import { Card, CardHeader, CardTitle } from '../ui/Card';

interface Series {
  key: string;
  label: string;
  formatValue?: (n: number) => string;
}

interface TrendLineChartProps {
  title: string;
  data: Array<Record<string, any>>;
  series: Series[];
  height?: number;
  xKey?: string;
}

export function TrendLineChart({ title, data, series, height = 300, xKey = 'period' }: TrendLineChartProps) {
  const chrome = useChartChrome();
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={chrome.gridline} vertical={false} />
          <XAxis dataKey={xKey} stroke={chrome.mutedInk} fontSize={11} tickLine={false} axisLine={{ stroke: chrome.baseline }} />
          <YAxis stroke={chrome.mutedInk} fontSize={11} tickLine={false} axisLine={false} width={50} />
          <Tooltip
            contentStyle={{ background: chrome.surface, border: `1px solid ${chrome.gridline}`, borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: chrome.secondaryInk }}
          />
          {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
          {series.map((s, i) => (
            <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={seriesColor(i)} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
}
