// Minimal, dependency-free SVG chart renderer used only for the static
// assets/results/*.png export (scripts/data-generator/generate-assets.ts).
// The live app renders its charts with Recharts in the browser — this
// exists purely to produce standalone analytical result images from the
// same underlying numbers, per the project brief. Palette matches
// frontend/src/lib/chartTheme.ts (dataviz skill's validated categorical set).

export const CATEGORICAL = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#e34948'];
export const CHROME = {
  surface: '#fcfcfb',
  primaryInk: '#0b0b0b',
  secondaryInk: '#52514e',
  mutedInk: '#898781',
  gridline: '#e1e0d9',
  baseline: '#c3c2b7',
};

const W = 900;
const H = 520;
const PAD = { top: 60, right: 40, bottom: 70, left: 90 };

function esc(s: string): string {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function svgHeader(title: string, subtitle?: string): string {
  return `<rect width="${W}" height="${H}" fill="${CHROME.surface}"/>
  <text x="${PAD.left}" y="36" font-family="Arial, sans-serif" font-size="22" font-weight="700" fill="${CHROME.primaryInk}">${esc(title)}</text>
  ${subtitle ? `<text x="${PAD.left}" y="56" font-family="Arial, sans-serif" font-size="13" fill="${CHROME.secondaryInk}">${esc(subtitle)}</text>` : ''}`;
}

function wrap(title: string, inner: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${svgHeader(title)}${inner}</svg>`;
}

export interface LineSeries { label: string; values: number[]; color?: string }

export function lineChartSvg(title: string, labels: string[], series: LineSeries[], yFormat: (n: number) => string = (n) => n.toLocaleString('en-IN')): string {
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const allValues = series.flatMap((s) => s.values).filter((v) => Number.isFinite(v));
  const maxV = Math.max(...allValues, 1) * 1.1;
  const minV = Math.min(0, ...allValues);
  const n = labels.length || 1;
  const x = (i: number) => PAD.left + (plotW * i) / Math.max(n - 1, 1);
  const y = (v: number) => PAD.top + plotH - ((v - minV) / (maxV - minV || 1)) * plotH;

  const gridLines = Array.from({ length: 5 }, (_, i) => {
    const v = minV + ((maxV - minV) * i) / 4;
    const yy = y(v);
    return `<line x1="${PAD.left}" y1="${yy}" x2="${W - PAD.right}" y2="${yy}" stroke="${CHROME.gridline}" stroke-width="1"/>
    <text x="${PAD.left - 10}" y="${yy + 4}" text-anchor="end" font-family="Arial" font-size="11" fill="${CHROME.mutedInk}">${yFormat(v)}</text>`;
  }).join('');

  const xLabels = labels
    .filter((_, i) => i % Math.max(Math.ceil(n / 8), 1) === 0)
    .map((l, idx) => {
      const i = idx * Math.max(Math.ceil(n / 8), 1);
      return `<text x="${x(i)}" y="${H - PAD.bottom + 20}" text-anchor="middle" font-family="Arial" font-size="10" fill="${CHROME.mutedInk}">${esc(l)}</text>`;
    }).join('');

  const lines = series.map((s, si) => {
    const color = s.color ?? CATEGORICAL[si % CATEGORICAL.length];
    // Skip NaN points entirely (rather than zero-filling) so a series that
    // only covers part of the label range — e.g. a forecast overlay — draws
    // as a clean partial line instead of spiking through zero.
    const points = s.values
      .map((v, i) => (Number.isFinite(v) ? `${x(i)},${y(v)}` : null))
      .filter((p): p is string => p !== null)
      .join(' ');
    return `<polyline points="${points}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  }).join('');

  const legend = series.map((s, si) => {
    const color = s.color ?? CATEGORICAL[si % CATEGORICAL.length];
    const lx = PAD.left + si * 160;
    return `<circle cx="${lx}" cy="${H - 22}" r="5" fill="${color}"/><text x="${lx + 12}" y="${H - 18}" font-family="Arial" font-size="12" fill="${CHROME.secondaryInk}">${esc(s.label)}</text>`;
  }).join('');

  return wrap(title, `${gridLines}${xLabels}${lines}${legend}`);
}

export interface BarDatum { label: string; value: number }

export function barChartSvg(title: string, data: BarDatum[], yFormat: (n: number) => string = (n) => n.toLocaleString('en-IN'), horizontal = false): string {
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const maxV = Math.max(...data.map((d) => d.value), 1) * 1.15;

  if (horizontal) {
    const barH = plotH / data.length;
    const bars = data.map((d, i) => {
      const w = (d.value / maxV) * plotW;
      const yy = PAD.top + i * barH + barH * 0.15;
      const color = CATEGORICAL[i % CATEGORICAL.length];
      return `<rect x="${PAD.left}" y="${yy}" width="${w}" height="${barH * 0.7}" rx="4" fill="${color}"/>
      <text x="${PAD.left - 10}" y="${yy + barH * 0.45}" text-anchor="end" font-family="Arial" font-size="11" fill="${CHROME.secondaryInk}">${esc(d.label.slice(0, 22))}</text>
      <text x="${PAD.left + w + 8}" y="${yy + barH * 0.45}" font-family="Arial" font-size="11" fill="${CHROME.mutedInk}">${yFormat(d.value)}</text>`;
    }).join('');
    return wrap(title, bars);
  }

  const barW = (plotW / data.length) * 0.6;
  const gap = (plotW / data.length) * 0.4;
  const bars = data.map((d, i) => {
    const h = (d.value / maxV) * plotH;
    const xx = PAD.left + i * (barW + gap) + gap / 2;
    const yy = PAD.top + plotH - h;
    const color = CATEGORICAL[i % CATEGORICAL.length];
    return `<rect x="${xx}" y="${yy}" width="${barW}" height="${h}" rx="4" fill="${color}"/>
    <text x="${xx + barW / 2}" y="${H - PAD.bottom + 20}" text-anchor="middle" font-family="Arial" font-size="10" fill="${CHROME.mutedInk}">${esc(d.label.slice(0, 14))}</text>`;
  }).join('');
  return wrap(title, bars);
}

export function donutChartSvg(title: string, dataIn: BarDatum[], valueFormat: (n: number) => string = (n) => n.toLocaleString('en-IN')): string {
  // Cap at 8 categorical slots (dataviz skill: fold overflow into "Other"
  // rather than repeating hues, which would make two slices indistinguishable).
  let data = dataIn;
  if (dataIn.length > 8) {
    const sorted = [...dataIn].sort((a, b) => b.value - a.value);
    const top = sorted.slice(0, 7);
    const other = sorted.slice(7).reduce((s, d) => s + d.value, 0);
    data = [...top, { label: 'Other', value: other }];
  }
  const cx = PAD.left + 140;
  const cy = PAD.top + (H - PAD.top - PAD.bottom) / 2;
  const rOuter = 150;
  const rInner = 85;
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  let angle = -Math.PI / 2;
  const slices = data.map((d, i) => {
    const frac = d.value / total;
    const a0 = angle;
    const a1 = angle + frac * Math.PI * 2;
    angle = a1;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const x0o = cx + rOuter * Math.cos(a0), y0o = cy + rOuter * Math.sin(a0);
    const x1o = cx + rOuter * Math.cos(a1), y1o = cy + rOuter * Math.sin(a1);
    const x0i = cx + rInner * Math.cos(a1), y0i = cy + rInner * Math.sin(a1);
    const x1i = cx + rInner * Math.cos(a0), y1i = cy + rInner * Math.sin(a0);
    const color = CATEGORICAL[i % CATEGORICAL.length];
    return `<path d="M${x0o},${y0o} A${rOuter},${rOuter} 0 ${large} 1 ${x1o},${y1o} L${x0i},${y0i} A${rInner},${rInner} 0 ${large} 0 ${x1i},${y1i} Z" fill="${color}" stroke="${CHROME.surface}" stroke-width="2"/>`;
  }).join('');

  const legend = data.map((d, i) => {
    const color = CATEGORICAL[i % CATEGORICAL.length];
    const lx = cx + 220;
    const ly = PAD.top + 10 + i * 24;
    return `<rect x="${lx}" y="${ly - 10}" width="12" height="12" rx="2" fill="${color}"/>
    <text x="${lx + 18}" y="${ly}" font-family="Arial" font-size="12" fill="${CHROME.secondaryInk}">${esc(d.label)} (${valueFormat(d.value)})</text>`;
  }).join('');

  return wrap(title, `${slices}${legend}`);
}

function truncate(s: string, max: number): string {
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

export function heatmapSvg(title: string, rowLabels: string[], colLabels: string[], matrix: number[][]): string {
  const leftPad = 210;
  const plotW = W - leftPad - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const cellW = plotW / colLabels.length;
  const cellH = plotH / rowLabels.length;
  const maxV = Math.max(...matrix.flat(), 1);

  const cells = matrix.flatMap((row, ri) => row.map((v, ci) => {
    const intensity = v / maxV;
    const color = intensityToColor(intensity);
    const x = leftPad + ci * cellW;
    const y = PAD.top + ri * cellH;
    return `<rect x="${x}" y="${y}" width="${cellW - 2}" height="${cellH - 2}" fill="${color}"/>`;
  })).join('');

  const rowL = rowLabels.map((l, ri) => `<text x="${leftPad - 10}" y="${PAD.top + ri * cellH + cellH / 2 + 4}" text-anchor="end" font-family="Arial" font-size="11" fill="${CHROME.mutedInk}">${esc(truncate(l, 28))}</text>`).join('');
  const colL = colLabels.map((l, ci) => `<text x="${leftPad + ci * cellW + cellW / 2}" y="${H - PAD.bottom + 18}" text-anchor="middle" font-family="Arial" font-size="9" fill="${CHROME.mutedInk}">${esc(l)}</text>`).join('');

  return wrap(title, `${cells}${rowL}${colL}`);
}

function intensityToColor(t: number): string {
  // light->dark blue sequential ramp (matches chartTheme sequential hue)
  const stops = ['#cde2fb', '#86b6ef', '#3987e5', '#1c5cab', '#0d366b'];
  const idx = Math.min(stops.length - 1, Math.floor(t * stops.length));
  return stops[idx];
}
