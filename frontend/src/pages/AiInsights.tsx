import { Sparkles, TrendingUp, TrendingDown, Minus, Activity, AlertTriangle, Target, Lightbulb, IndianRupee } from 'lucide-react';
import { useDomainQuery } from '@/hooks/useDomainQuery';
import { FilterBar } from '@/components/FilterBar';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge, severityVariant } from '@/components/ui/Badge';
import { ChartSkeleton } from '@/components/ui/Skeleton';
import { formatCurrency, titleCase } from '@/lib/utils';
import { motion } from 'framer-motion';

const TREND_ICON: Record<string, any> = { improving: TrendingUp, declining: TrendingDown, stable: Minus, volatile: Activity };
const TREND_COLOR: Record<string, string> = { improving: 'text-emerald-600', declining: 'text-rose-600', stable: 'text-slate-400', volatile: 'text-amber-600' };

export default function AiInsights() {
  const { data, isLoading } = useDomainQuery('ai-insights', '/ai-insights');

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-brand-600" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">AI Insights</h1>
      </div>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
        Deterministic anomaly detection, trend classification and recommendations computed from the live dataset — works fully offline, no external AI API required.
      </p>
      <FilterBar />

      {isLoading && <ChartSkeleton height={500} />}

      {data && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
          <Card className="bg-gradient-to-br from-brand-700 to-brand-900 text-white border-0">
            <div className="flex items-center gap-2 mb-2 text-brand-200 text-xs font-semibold uppercase tracking-wide"><Target className="h-3.5 w-3.5" /> Executive Summary</div>
            <p className="text-sm leading-relaxed">{data.executiveSummary}</p>
            {data.potentialCostImpact > 0 && (
              <div className="mt-4 flex items-center gap-2 text-sm text-brand-100">
                <IndianRupee className="h-4 w-4" /> Potential cost impact identified: <span className="font-bold text-white">{formatCurrency(data.potentialCostImpact)}</span>
              </div>
            )}
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Performance Trends</CardTitle></CardHeader>
              <div className="space-y-3">
                {data.trends.map((t: any) => {
                  const Icon = TREND_ICON[t.direction] ?? Minus;
                  return (
                    <div key={t.metric} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 dark:border-slate-800">
                      <span className="text-sm text-slate-700 dark:text-slate-300">{t.metric}</span>
                      <span className={`flex items-center gap-1.5 text-xs font-semibold ${TREND_COLOR[t.direction]}`}>
                        <Icon className="h-3.5 w-3.5" /> {titleCase(t.direction)} ({t.slopePct > 0 ? '+' : ''}{t.slopePct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card>
              <CardHeader><CardTitle>Detected Anomalies</CardTitle></CardHeader>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {data.anomalies.length === 0 && <p className="text-sm text-slate-400">No statistical anomalies detected in this period.</p>}
                {data.anomalies.map((a: any) => (
                  <div key={a.id} className="rounded-lg border border-slate-100 p-3 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{a.title}</span>
                      <Badge variant={severityVariant(a.severity)}>{a.severity}</Badge>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{a.message}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Operational Risks</CardTitle></CardHeader>
            <div className="space-y-2">
              {data.risks.length === 0 && <p className="text-sm text-slate-400">No elevated risks identified.</p>}
              {data.risks.map((r: any) => (
                <div key={r.id} className="flex items-start gap-3 rounded-lg border border-slate-100 p-3 dark:border-slate-800">
                  <AlertTriangle className="h-4 w-4 mt-0.5 text-amber-500 shrink-0" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{r.title}</span>
                      <Badge variant={severityVariant(r.severity)}>{r.severity}</Badge>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{r.message}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Root Cause Analysis</CardTitle></CardHeader>
              <div className="space-y-2">
                {data.rootCauseAnalysis.map((r: any) => (
                  <div key={r.id} className="rounded-lg border border-slate-100 p-3 dark:border-slate-800">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{r.title}</span>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{r.message}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader><CardTitle>Predictions <span className="text-[10px] font-normal text-slate-400 normal-case">(linear trend estimate)</span></CardTitle></CardHeader>
              <div className="space-y-3">
                {data.predictions.map((p: any) => (
                  <div key={p.metric} className="rounded-lg border border-slate-100 p-3 dark:border-slate-800">
                    <div className="text-sm font-medium text-slate-800 dark:text-slate-200 mb-1">{p.metric}</div>
                    <div className="flex gap-2 text-xs">
                      {p.forecast.map((v: number, i: number) => (
                        <span key={i} className="rounded bg-brand-50 px-2 py-1 font-medium text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">{p.periods[i]}: {v.toLocaleString('en-IN')}</span>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-400">{p.note}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-1.5"><Lightbulb className="h-4 w-4 text-amber-500" /> Recommended Actions</CardTitle></CardHeader>
            <div className="space-y-2">
              {data.recommendations.map((r: any) => (
                <div key={r.id} className="rounded-lg bg-emerald-50 p-3 dark:bg-emerald-900/20">
                  <span className="text-sm font-medium text-emerald-900 dark:text-emerald-200">{r.title}</span>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">{r.message}</p>
                  {r.estimatedCostImpact > 0 && <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-200 mt-1">Est. impact: {formatCurrency(r.estimatedCostImpact)}</p>}
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
