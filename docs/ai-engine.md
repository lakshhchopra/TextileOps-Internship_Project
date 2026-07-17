# AI Insights Engine

## Core principle

**The app works fully offline.** `AI_PROVIDER=none` (the default — see
`.env.example`) runs a completely deterministic insights engine
(`backend/src/ai/insights.ts`) with no external API calls. Every anomaly,
risk, trend, root cause, prediction and recommendation it returns is
computed directly from the database using the statistical methods in
[analytics.md](analytics.md) — there is no mode in which this app shows
fabricated or placeholder AI output.

An optional LLM integration point exists (`AI_PROVIDER=openai|anthropic`
in `.env.example`) for turning the *already-computed* structured analysis
into more natural prose narration. That integration is not implemented in
this pass — the deterministic engine's `buildExecutiveSummary()` already
produces readable natural-language summaries from the structured findings,
and wiring an LLM on top is additive (narration only), never a
replacement for the underlying computation. This is a deliberate
design boundary: **the reasoning must be based on actual calculated
analytics**, per the project brief's final rule, regardless of whether an
LLM is narrating it.

## What it computes, and how

For the selected date range, `generateAiInsights()`:

1. **Anomalies** — runs `detectZScoreAnomalies()` (see
   [analytics.md](analytics.md)) over the downtime, defect-rate, cost and
   energy trend series, producing one `Insight` per flagged point with a
   severity derived from how many standard deviations out it is.
2. **Trends** — classifies operational efficiency, downtime, defect rate,
   operating cost and energy consumption as improving/declining/stable/
   volatile via `classifyTrend()`.
3. **Risks** — identifies the production line with the largest downtime
   share in the period, and counts machines with `healthScore < 55`
   (an explicit, inspectable threshold, not a black box).
4. **Root cause analysis** — the single largest downtime reason category
   and the single largest defect category by volume, with their share of
   the total.
5. **Predictions** — a linear forecast (see [analytics.md](analytics.md))
   for production output and operating cost, 4 periods ahead, always
   labeled as an estimate.
6. **Recommendations** — derived mechanically from the risks/trends above
   (e.g. a risk about a specific line's downtime produces a recommendation
   to review that line's maintenance schedule, with an estimated cost
   impact computed from the actual downtime hours × an hourly cost
   assumption) — never free-floating advice disconnected from a specific
   finding.
7. **Executive summary** — `buildExecutiveSummary()` assembles one
   paragraph from the trend directions, critical-item count and
   recommendation count. It's string templating over real numbers, not a
   model generating prose — which is why it's reliable with zero
   configuration.

## Example (real output against the demo dataset)

```json
{
  "executiveSummary": "In the selected period, Operational Efficiency, Defect Rate are trending favorably. 1 critical item requires immediate attention. 2 data-driven recommendations are provided below.",
  "risks": [{ "title": "Line X carries the highest downtime exposure", ... }],
  "recommendations": [{ "title": "Review maintenance schedule for Line X", "estimatedCostImpact": 42000, ... }]
}
```

This was captured live from `GET /api/ai-insights?preset=1y` against the
generated dataset — not a hand-written example.

## Why not just call an LLM for everything

Three reasons, in order of importance:

1. **Grounding.** An LLM given raw numbers and asked to "find insights"
   will sometimes produce plausible-sounding but statistically
   unsupported claims. Every finding here traces back to a specific,
   inspectable computation.
2. **Reliability without a key.** The brief requires the app to work
   without an external AI API. A deterministic engine *is* that
   requirement, not a fallback bolted onto an LLM-first design.
3. **Cost and latency.** Every dashboard load would otherwise incur an LLM
   call; the deterministic engine runs in milliseconds.

## Extending with a real LLM later

The integration point is `AI_PROVIDER` in `.env.example`. The intended
shape: a `narrateInsights(report: AiInsightsReport): Promise<string>`
function that takes the *already-computed* `AiInsightsReport` (see the
TypeScript interface in `backend/src/ai/insights.ts`) and asks an LLM to
rewrite `executiveSummary` in a more natural voice, or to draft the prose
for `docs`/reports — never to invent the `anomalies`/`risks`/
`recommendations` arrays themselves.
