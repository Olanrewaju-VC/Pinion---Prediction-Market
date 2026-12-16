"use client";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../convex/_generated/api";

export type ChartOutcome = { instrument: string; label: string; nowPrice: number | null };

const RANGES = [
  { key: "1h", label: "1H", ms: 3600_000 },
  { key: "6h", label: "6H", ms: 6 * 3600_000 },
  { key: "1d", label: "1D", ms: 86_400_000 },
  { key: "7d", label: "7D", ms: 7 * 86_400_000 },
] as const;
const COLORS = ["text-light-primary dark:text-dark-primary", "text-light-tertiary dark:text-dark-tertiary", "text-light-secondary dark:text-dark-secondary"];
const W = 640, H = 220, PAD = { l: 36, r: 12, t: 12, b: 22 };

export type Pt = { t: number; v: number };


/** Chance over time for each outcome, from the exchange's live prices. Hover or drag to read any moment. */
export function PriceChart({ outcomes, seed = {} }: { outcomes: ChartOutcome[]; /** Past points from exchange candles, by instrument. Filled in under our own recorded prices. */ seed?: Record<string, Pt[]> }) {
  const watch = useMutation(api.prices.watch);
  const [range, setRange] = useState<(typeof RANGES)[number]>(RANGES[1]);
  const [now, setNow] = useState(0); // set after mount so the server and browser render the same HTML
  const [hover, setHover] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const shown = outcomes.slice(0, 3);
  const key = shown.map((o) => o.instrument).join("|");

  useEffect(() => {
    setNow(Date.now());
    watch({ instruments: shown.map((o) => o.instrument) }).catch(() => {});
    const t = setInterval(() => { setNow(Date.now()); watch({ instruments: shown.map((o) => o.instrument) }).catch(() => {}); }, 30_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, watch]);

  const since = now - range.ms;
  const h0 = useQuery(api.prices.history, shown[0] ? { instrument: shown[0].instrument, sinceMs: Math.floor(since / 60_000) * 60_000 } : "skip");
  const h1 = useQuery(api.prices.history, shown[1] ? { instrument: shown[1].instrument, sinceMs: Math.floor(since / 60_000) * 60_000 } : "skip");
  const h2 = useQuery(api.prices.history, shown[2] ? { instrument: shown[2].instrument, sinceMs: Math.floor(since / 60_000) * 60_000 } : "skip");

  const series: Pt[][] = useMemo(() => {
    return [h0, h1, h2].slice(0, shown.length).map((h, i) => {
      const own: Pt[] = (h ?? []).filter((r) => r.ask !== null).map((r) => ({ t: r.t, v: (r.ask as number) * 100 }));
      const firstOwn = own[0]?.t ?? Infinity;
      const past = (seed[shown[i]!.instrument] ?? []).filter((p) => p.t >= since && p.t < firstOwn);
      const pts: Pt[] = [...past, ...own];
      const live = shown[i]!.nowPrice;
      if (live !== null) pts.push({ t: now, v: live * 100 });
      return pts;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [h0, h1, h2, key, now]);

  const all = series.flat();
  if (now === 0) return <div className="h-[260px] rounded-lg bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60" aria-busy="true" />;
  const loading = h0 === undefined;
  const tMin = all.length ? Math.min(...all.map((p) => p.t)) : since;
  const tMax = Math.max(now, ...(all.length ? [all.at(-1)!.t] : []));
  const span = Math.max(tMax - tMin, 60_000);
  const vMin = all.length ? Math.max(0, Math.floor(Math.min(...all.map((p) => p.v)) / 10) * 10 - 5) : 0;
  const vMax = all.length ? Math.min(100, Math.ceil(Math.max(...all.map((p) => p.v)) / 10) * 10 + 5) : 100;
  const x = (t: number) => PAD.l + ((t - tMin) / span) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - (v - vMin) / Math.max(vMax - vMin, 1)) * (H - PAD.t - PAD.b);

  const path = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const at = (pts: Pt[], t: number) => pts.reduce<Pt | null>((best, p) => (p.t <= t ? p : best), null);

  function move(clientX: number) {
    const r = svg.current?.getBoundingClientRect();
    if (!r) return;
    const px = ((clientX - r.left) / r.width) * W;
    setHover(Math.min(Math.max(tMin + ((px - PAD.l) / (W - PAD.l - PAD.r)) * span, tMin), tMax));
  }
  const ticks = [vMin, Math.round((vMin + vMax) / 2), vMax];
  const hasLine = all.length >= 2;

  return (
    <section aria-label="Chance over time" className="flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-md flex-wrap">
        <ul className="flex gap-gutter-md flex-wrap">
          {shown.map((o, i) => {
            const last = series[i]?.at(-1);
            const hv = hover !== null ? at(series[i] ?? [], hover) : null;
            const v = (hv ?? last)?.v;
            return (
              <li key={o.instrument} className={`flex items-center gap-gutter-xs font-label text-label-md ${COLORS[i]}`}>
                <span className="w-2.5 h-2.5 rounded-full bg-current" aria-hidden="true" />
                <span className="text-light-on-surface dark:text-dark-on-surface">{o.label.replace(/ to win$/, "")}</span>
                <span className="tabular-nums font-numeric">{v !== undefined ? `${v.toFixed(0)}%` : "—"}</span>
              </li>
            );
          })}
        </ul>
        <div role="group" aria-label="Time range" className="flex gap-1">
          {RANGES.map((r) => (
            <button key={r.key} onClick={() => setRange(r)} aria-pressed={range.key === r.key} className={`press min-h-[28px] px-gutter-md rounded-full font-label text-label-md ${range.key === r.key ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container dark:bg-dark-surface-container"}`}>{r.label}</button>
          ))}
        </div>
      </div>

      <div className="relative rounded-lg bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 border border-light-outline-variant/40 dark:border-dark-outline-variant/40">
        <svg
          ref={svg}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto touch-none select-none"
          role="img"
          aria-label="Line chart of each outcome's chance over time"
          onPointerMove={(e) => move(e.clientX)}
          onPointerLeave={() => setHover(null)}
        >
          {ticks.map((v) => (
            <g key={v}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="stroke-light-outline-variant/40 dark:stroke-dark-outline-variant/50" strokeDasharray="3 4" />
              <text x={PAD.l - 6} y={y(v) + 3} textAnchor="end" className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant" fontSize="10">{v}%</text>
            </g>
          ))}
          {[0, 0.5, 1].map((f) => (
            <text key={f} x={PAD.l + f * (W - PAD.l - PAD.r)} y={H - 6} textAnchor={f === 0 ? "start" : f === 1 ? "end" : "middle"} className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant" fontSize="10">
              {new Date(tMin + f * span).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" })}
            </text>
          ))}
          {series.map((pts, i) => (
            <g key={shown[i]!.instrument} className={COLORS[i]}>
              {pts.length >= 2 && <path d={path(pts)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 4px currentColor)" }} />}
              {pts.length >= 1 && <circle cx={x(pts.at(-1)!.t)} cy={y(pts.at(-1)!.v)} r="4" fill="currentColor" />}
              {hover !== null && at(pts, hover) && <circle cx={x(at(pts, hover)!.t)} cy={y(at(pts, hover)!.v)} r="4.5" fill="currentColor" stroke="white" strokeWidth="1.5" />}
            </g>
          ))}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} className="stroke-light-outline dark:stroke-dark-outline" strokeWidth="1" />}
        </svg>
        {hover !== null && (
          <div className="pointer-events-none absolute top-2 right-3 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 px-gutter-md py-gutter-xs font-label text-label-md tabular-nums">
            {new Date(hover).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}
          </div>
        )}
        {!loading && !hasLine && (
          <p className="absolute inset-x-0 bottom-8 text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Prices are being recorded. The line builds as time passes.</p>
        )}
      </div>
    </section>
  );
}

