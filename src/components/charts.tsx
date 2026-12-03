// Small, dependency-free SVG charts. Colours come from Tailwind classes (light + dark), geometry from
// SVG attributes only (no inline style), so they work under the strict CSP. Every mark has a <title> tooltip.
import clsx from "clsx";

export type Slice = { label: string; value: number; stroke: string; dot: string };

const R = 40;          // donut radius in a 100x100 box
const GAP = 1.2;       // visual gap between segments (in % of the circle)

/** Donut with a centre figure and a legend that carries every name and number (never colour alone). */
export function DonutChart({ slices, centerLabel, nodata }: { slices: Slice[]; centerLabel: string; nodata: string }) {
  const total = slices.reduce((a, s) => a + s.value, 0);
  const live = slices.filter((s) => s.value > 0);
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <figure className="relative h-36 w-36 shrink-0" role="img" aria-label={`${centerLabel}: ${total}`}>
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r={R} fill="none" strokeWidth="11" className="stroke-slate-200 dark:stroke-slate-800" />
          {total > 0 && live.map((s) => {
            const pct = (s.value / total) * 100;
            const len = live.length > 1 ? Math.max(pct - GAP, 0.01) : pct;
            const el = (
              <circle
                key={s.label} cx="50" cy="50" r={R} fill="none" strokeWidth="11" pathLength={100}
                strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={-offset - (live.length > 1 ? GAP / 2 : 0)}
                className={clsx(s.stroke, "transition-all duration-700")}
              >
                <title>{`${s.label}: ${s.value} (${Math.round(pct)}%)`}</title>
              </circle>
            );
            offset += pct;
            return el;
          })}
        </svg>
        <figcaption className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold leading-none">{total}</span>
          <span className="mt-1 text-[11px] font-medium uppercase tracking-wide text-slate-500">{centerLabel}</span>
        </figcaption>
      </figure>

      <ul className="w-full min-w-0 space-y-2 text-sm">
        {total === 0 && <li className="text-slate-500">{nodata}</li>}
        {slices.map((s) => (
          <li key={s.label} className="flex items-center gap-2.5">
            <span className={clsx("h-3 w-3 shrink-0 rounded-sm", s.dot)} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-slate-600 dark:text-slate-300">{s.label}</span>
            <span className="font-semibold tabular-nums">{s.value}</span>
            <span className="w-10 text-right text-xs tabular-nums text-slate-400">{total ? Math.round((s.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const niceMax = (v: number) => {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
};

export type Bar = { label: string; value: number; tip?: string };

/** Column chart: one series, thin rounded bars on a baseline, 3 recessive gridlines, sparse x labels. */
export function BarChart({ data, unit, nodata, wide }: { data: Bar[]; unit: string; nodata: string; wide?: boolean }) {
  // viewBox matches the rendered width, so text stays a constant, readable size
  const W = wide ? 960 : 460, H = wide ? 190 : 170, L = 34, B = 24, T = 8, RGT = 6;
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const iw = W - L - RGT, ih = H - T - B;
  const band = iw / Math.max(data.length, 1);
  const bw = Math.min(wide ? 26 : 18, band * 0.62);
  const y = (v: number) => T + ih - (v / max) * ih;
  const empty = data.every((d) => d.value === 0);
  const ticks = [0, max / 2, max];
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={unit}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - RGT} y1={y(t)} y2={y(t)} strokeWidth="1" className={t === 0 ? "stroke-slate-300 dark:stroke-slate-600" : "stroke-slate-200 dark:stroke-slate-800"} />
            <text x={L - 6} y={y(t) + 3.5} textAnchor="end" className="fill-slate-500 text-[10px]">{Math.round(t * 10) / 10}</text>
          </g>
        ))}
        {empty && <text x={L + iw / 2} y={T + ih / 2 + 4} textAnchor="middle" className="fill-slate-400 text-[12px]">{nodata}</text>}
        {data.map((d, i) => {
          const x = L + i * band + (band - bw) / 2;
          const h = d.value > 0 ? Math.max(ih - (y(d.value) - T), 3) : 0;
          const top = T + ih - h;
          const r = Math.min(4, bw / 2, h);
          return (
            <g key={i} className="group">
              {/* wide invisible hit area, bigger than the mark */}
              <rect x={L + i * band} y={T} width={band} height={ih} className="fill-transparent group-hover:fill-brand-500/5" />
              {h > 0 && (
                <path
                  d={`M${x},${T + ih} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${T + ih} Z`}
                  className="fill-brand-600 transition-opacity group-hover:opacity-80 dark:fill-brand-400"
                />
              )}
              <title>{`${d.tip ?? d.label}: ${d.value} ${unit}`}</title>
              {(i === 0 || i === data.length - 1 || i === Math.floor(data.length / 2)) && (
                <text x={x + bw / 2} y={H - 6} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} className="fill-slate-500 text-[10px]">{d.label}</text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Titled card around a chart. */
export function ChartCard({ title, sub, action, children, className }: { title: string; sub?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={clsx("card flex flex-col", className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold">{title}</h2>
          {sub && <p className="text-xs text-slate-500">{sub}</p>}
        </div>
        {action}
      </div>
      <div className="flex-1">{children}</div>
    </section>
  );
}

/** Status colours (fixed meaning): active=green, pending=amber, expired=red, suspended=orange, rejected/neutral=slate. */
export const tone = {
  green: { stroke: "stroke-emerald-500", dot: "bg-emerald-500" },
  amber: { stroke: "stroke-amber-400", dot: "bg-amber-400" },
  red: { stroke: "stroke-rose-500", dot: "bg-rose-500" },
  orange: { stroke: "stroke-orange-400", dot: "bg-orange-400" },
  slate: { stroke: "stroke-slate-400", dot: "bg-slate-400" },
  blue: { stroke: "stroke-brand-500", dot: "bg-brand-500" },
} as const;
