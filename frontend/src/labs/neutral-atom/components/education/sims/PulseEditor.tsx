import { useRef, useState } from "react";
import type { Schedule } from "@lab-na/physics/analog";

/**
 * A piecewise-linear editor for Ω(t) and Δ(t). The points are draggable
 * vertically (the times stay where they are, except that points can be added
 * by splitting the longest segment). Each trace has its own axis range. The
 * values are in rad/s and seconds, the same units the solver takes, but the
 * labels are in MHz and µs.
 */

const W = 340;
const H = 120;
const M = { l: 40, r: 10, t: 8, b: 20 };

type Props = {
  schedule: Schedule;
  omegaMax: number;
  deltaMax: number;
  onChange: (s: Schedule) => void;
};

export function PulseEditor({ schedule, omegaMax, deltaMax, onChange }: Props) {
  const T = schedule.t[schedule.t.length - 1] ?? 1e-6;
  return (
    <figure className="plot pulse-editor" aria-label="Pulse editor">
      <figcaption className="eyebrow">Drag the points to edit the pulse</figcaption>
      <Trace title="Rabi frequency Ω (MHz)" color="var(--cat-laser)" t={schedule.t} v={schedule.omega} lo={0} hi={omegaMax * 1.1} T={T} onChange={(v) => onChange({ ...schedule, omega: v })} />
      <Trace title="Detuning Δ (MHz)" color="var(--cat-atom)" t={schedule.t} v={schedule.delta} lo={-deltaMax * 1.2} hi={deltaMax * 1.2} T={T} onChange={(v) => onChange({ ...schedule, delta: v })} />
      <div className="btn-row">
        <button
          type="button"
          onClick={() => {
            let at = 0;
            for (let i = 1; i < schedule.t.length; i += 1) if (schedule.t[i]! - schedule.t[i - 1]! > schedule.t[at + 1]! - schedule.t[at]!) at = i - 1;
            const mid = (schedule.t[at]! + schedule.t[at + 1]!) / 2;
            const avg = (a: number[]) => (a[at]! + a[at + 1]!) / 2;
            const ins = <X,>(a: X[], x: X) => [...a.slice(0, at + 1), x, ...a.slice(at + 1)];
            onChange({ t: ins(schedule.t, mid), omega: ins(schedule.omega, avg(schedule.omega)), delta: ins(schedule.delta, avg(schedule.delta)) });
          }}
          disabled={schedule.t.length >= 12}
        >
          Add point
        </button>
        <button
          type="button"
          onClick={() => {
            if (schedule.t.length <= 3) return;
            const k = Math.floor(schedule.t.length / 2);
            onChange({ t: schedule.t.filter((_, i) => i !== k), omega: schedule.omega.filter((_, i) => i !== k), delta: schedule.delta.filter((_, i) => i !== k) });
          }}
          disabled={schedule.t.length <= 3}
        >
          Remove middle point
        </button>
      </div>
    </figure>
  );
}

function Trace({ title, color, t, v, lo, hi, T, onChange }: { title: string; color: string; t: number[]; v: number[]; lo: number; hi: number; T: number; onChange: (v: number[]) => void }) {
  const ref = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const x = (tt: number) => M.l + (tt / T) * (W - M.l - M.r);
  const y = (vv: number) => M.t + (1 - (vv - lo) / (hi - lo)) * (H - M.t - M.b);
  const fromY = (py: number) => lo + (1 - (py - M.t) / (H - M.t - M.b)) * (hi - lo);
  const MHz = TWO_PI_MHZ;
  const move = (e: React.PointerEvent) => {
    if (drag === null || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    const py = ((e.clientY - box.top) / box.height) * H;
    const next = v.slice();
    const value = Math.min(hi, Math.max(lo, fromY(py)));
    next[drag] = value;
    onChange(next);
  };
  const ticks = [lo, (lo + hi) / 2, hi];
  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} role="group" aria-label={title} onPointerMove={move} onPointerUp={() => setDrag(null)} onPointerLeave={() => setDrag(null)} style={{ width: "100%", touchAction: "none" }}>
      <title>{title}</title>
      <text x={M.l} y={M.t + 6} className="tick" textAnchor="start">{title}</text>
      {ticks.map((tk, i) => (
        <g key={i}>
          <line x1={M.l} x2={W - M.r} y1={y(tk)} y2={y(tk)} className="grid" />
          <text x={M.l - 4} y={y(tk) + 3} textAnchor="end" className="tick">{(tk / MHz).toFixed(1)}</text>
        </g>
      ))}
      <line x1={M.l} x2={W - M.r} y1={y(0)} y2={y(0)} className="axis" />
      <text x={W - M.r} y={H - 4} textAnchor="end" className="tick">{(T * 1e6).toFixed(1)} µs</text>
      <polyline fill="none" stroke={color} strokeWidth={2} points={t.map((tt, i) => `${x(tt)},${y(v[i]!)}`).join(" ")} />
      {t.map((tt, i) => (
        <circle key={i} cx={x(tt)} cy={y(v[i]!)} r={6} fill={color} stroke="var(--surface)" strokeWidth={2} tabIndex={0} role="slider" aria-label={`${title} point ${i + 1}`} aria-valuenow={Number((v[i]! / MHz).toFixed(2))} style={{ cursor: "ns-resize" }} onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); setDrag(i); }} onKeyDown={(e) => {
          const step = (hi - lo) / 40;
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            const next = v.slice();
            next[i] = Math.min(hi, Math.max(lo, v[i]! + (e.key === "ArrowUp" ? step : -step)));
            onChange(next);
          }
        }} />
      ))}
    </svg>
  );
}

/** rad/s per MHz of frequency (2 pi x 1e6). */
const TWO_PI_MHZ = 2 * Math.PI * 1e6;
