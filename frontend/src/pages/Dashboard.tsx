import { Factory, Gauge, IndianRupee, Wallet, TrendingDown, ShieldCheck, Bell, PiggyBank } from 'lucide-react';
import { useDomainQuery } from '@/hooks/useDomainQuery';
import { StatCard } from '@/components/StatCard';
import { FilterBar } from '@/components/FilterBar';
import { TrendLineChart } from '@/components/charts/TrendLineChart';
import { StatCardSkeleton, ChartSkeleton } from '@/components/ui/Skeleton';
import { formatCompact, formatCurrency, formatNumber, formatPct } from '@/lib/utils';
import { motion } from 'framer-motion';

export default function Dashboard() {
  const { data, isLoading } = useDomainQuery('dashboard', '/dashboard');

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Executive Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Plant-wide operational, financial and quality overview.</p>
        </div>
      </div>
      <FilterBar />

      {isLoading && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">
          {Array.from({ length: 8 }).map((_, i) => <StatCardSkeleton key={i} />)}
        </div>
      )}

      {data && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-6">
          <StatCard label="Production" value={data.kpis.production.value} format={(n) => formatCompact(n)} growthPct={data.kpis.production.growthPct} icon={Factory} />
          <StatCard label="Operational Efficiency" value={data.kpis.operationalEfficiency.value} format={(n) => formatPct(n)} icon={Gauge} accent="text-emerald-600" />
          <StatCard label="Revenue" value={data.kpis.revenue.value} format={(n) => formatCurrency(n)} growthPct={data.kpis.revenue.growthPct} icon={IndianRupee} />
          <StatCard label="Cost" value={data.kpis.cost.value} format={(n) => formatCurrency(n)} growthPct={data.kpis.cost.growthPct} growthIsGood="down" icon={Wallet} />
          <StatCard label="Cost Savings" value={data.kpis.costSavings.value} format={(n) => formatCurrency(n)} icon={PiggyBank} accent="text-emerald-600" />
          <StatCard label="Downtime" value={data.kpis.downtime.value} format={(n) => `${formatNumber(n, 0)}h`} growthPct={data.kpis.downtime.growthPct} growthIsGood="down" icon={TrendingDown} />
          <StatCard label="Quality" value={data.kpis.quality.value} format={(n) => formatPct(n)} icon={ShieldCheck} accent="text-emerald-600" />
          <StatCard label="Active Alerts" value={data.kpis.activeAlerts.value} format={(n) => formatNumber(n, 0)} icon={Bell} accent="text-amber-600" />
        </motion.div>
      )}

      {isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => <ChartSkeleton key={i} />)}
        </div>
      ) : data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <TrendLineChart title="Production Trend" data={data.trends.production} series={[{ key: 'planned', label: 'Planned' }, { key: 'produced', label: 'Produced' }, { key: 'accepted', label: 'Accepted' }]} />
          <TrendLineChart title="Revenue Trend" data={data.trends.revenue} series={[{ key: 'revenue', label: 'Revenue' }, { key: 'cost', label: 'Cost' }]} />
          <TrendLineChart title="Operational Efficiency Trend" data={data.trends.efficiency} series={[{ key: 'efficiencyPct', label: 'Efficiency %' }]} />
          <TrendLineChart title="Cost Trend" data={data.trends.cost} series={[{ key: 'cost', label: 'Cost (INR)' }]} />
          <TrendLineChart title="Downtime Trend" data={data.trends.downtime} series={[{ key: 'downtimeHours', label: 'Downtime (hrs)' }]} />
          <TrendLineChart title="Quality Trend" data={data.trends.quality} series={[{ key: 'qualityPct', label: 'Quality %' }]} />
        </div>
      )}
    </div>
  );
}
