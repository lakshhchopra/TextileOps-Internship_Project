import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { useChartChrome, seriesColor } from '@/lib/chartTheme';
import { Card, CardHeader, CardTitle } from '../ui/Card';

interface DonutChartProps {
  title: string;
  data: Array<Record<string, any>>;
  dataKey: string;
  nameKey: string;
  height?: number;
  valueFormatter?: (n: number) => string;
}

export function DonutChart({ title, data, dataKey, nameKey, height = 280, valueFormatter }: DonutChartProps) {
  const chrome = useChartChrome();
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie data={data} dataKey={dataKey} nameKey={nameKey} innerRadius="55%" outerRadius="80%" paddingAngle={2} strokeWidth={2} stroke={chrome.surface}>
            {data.map((_, i) => <Cell key={i} fill={seriesColor(i)} />)}
          </Pie>
          <Tooltip
            contentStyle={{ background: chrome.surface, border: `1px solid ${chrome.gridline}`, borderRadius: 8, fontSize: 12 }}
            formatter={(v: number) => (valueFormatter ? valueFormatter(v) : v.toLocaleString('en-IN'))}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} layout="vertical" verticalAlign="middle" align="right" />
        </PieChart>
      </ResponsiveContainer>
    </Card>
  );
}
