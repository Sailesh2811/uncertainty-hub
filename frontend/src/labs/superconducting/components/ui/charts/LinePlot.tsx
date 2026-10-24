import { useId, type ReactNode } from "react";

/**
 * A small SVG plot. Every chart in the simulation panels is one of these, so
 * they share axes, ticks, colours and the way a current operating point is
 * marked. No dependency: the data is a few hundred points at most.
 */

export type Series = {
  x: ArrayLike<number>;
  y: ArrayLike<number>;
  color?: string;
  width?: number;
  dash?: string;
  /** Draw as vertical stems instead of a line. */
  stems?: boolean;
  /** Fill down to the x axis. */
  area?: boolean;
  label?: string;
};

export type Mark = { x: number; y: number; color?: string; label?: string; r?: number };
export type Band = { x1: number; x2: number; color: string; label?: string };
export type Guide = { value: number; label?: string; color?: string; dash?: string };

type Props = {
  series: Series[];
  xLabel?: string;
  yLabel?: string;
  xDomain?: [number, number];
  yDomain?: [number, number];
  xLog?: boolean;
  yLog?: boolean;
  marks?: Mark[];
  hGuides?: Guide[];
  vGuides?: Guide[];
  /** Shaded regions of the y axis between two series, as polygons in data space. */
  polygons?: { points: [number, number][]; color: string }[];
  height?: number;
  title: string;
  /** Called with the x value under the pointer on click. */
  onPick?: (x: number) => void;
  formatX?: (v: number) => string;
  formatY?: (v: number) => string;
  legend?: boolean;
  children?: ReactNode;
};

const W = 340;
const M = { l: 44, r: 10, t: 10, b: 30 };

export function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const out: number[] = [];
  if (!Number.isFinite(step) || step <= 0) return out;
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-6 && out.length < 40; v += step) out.push(+v.toPrecision(12));
  return out;
}

function logTicks(min: number, max: number): number[] {
  const out: number[] = [];
  if (!(min > 0) || !(max > min) || !Number.isFinite(max)) return out;
  const lo = Math.ceil(Math.log10(min));
  const hi = Math.floor(Math.log10(max));
  // Bounded so a degenerate range can never loop for long.
  for (let e = lo; e <= hi && out.length < 40; e += 1) out.push(10 ** e);
  return out;
}

export const defaultFormat = (v: number) => {
  const a = Math.abs(v);
  if (v === 0) return "0";
  if (a >= 1e4 || a < 1e-2) return v.toExponential(0).replace("e+", "e");
  if (a >= 100) return v.toFixed(0);
  if (a >= 10) return v.toFixed(1);
  return v.toFixed(2).replace(/\.?0+$/, "");
};

export function LinePlot({
  series,
  xLabel,
  yLabel,
  xDomain,
  yDomain,
  xLog,
  yLog,
  marks = [],
  hGuides = [],
  vGuides = [],
  polygons = [],
  height = 170,
  title,
  onPick,
  formatX = defaultFormat,
  formatY = defaultFormat,
  legend,
  children,
}: Props) {
  const id = useId();
  const H = height;
  let xMin = Infinity;
  let xMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const s of series) {
    for (let i = 0; i < s.x.length; i += 1) {
      const xv = s.x[i]!;
      const yv = s.y[i]!;
      if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue;
      if (xLog && xv <= 0) continue;
      if (yLog && yv <= 0) continue;
      xMin = Math.min(xMin, xv);
      xMax = Math.max(xMax, xv);
      yMin = Math.min(yMin, yv);
      yMax = Math.max(yMax, yv);
    }
  }
  for (const p of polygons) for (const [px, py] of p.points) {
    xMin = Math.min(xMin, px);
    xMax = Math.max(xMax, px);
    yMin = Math.min(yMin, py);
    yMax = Math.max(yMax, py);
  }
  if (!Number.isFinite(xMin)) {
    xMin = 0;
    xMax = 1;
  }
  if (!Number.isFinite(yMin)) {
    yMin = 0;
    yMax = 1;
  }
  // A log axis cannot start at zero. With no data yet, fall back to a sane decade range.
  if (xLog && !(xMin > 0)) {
    xMin = 1e-3;
    xMax = 1;
  }
  if (yLog && !(yMin > 0)) {
    yMin = 1e-3;
    yMax = 1;
  }
  const [x0, x1] = xDomain ?? [xMin, xMax === xMin ? (xLog ? xMax * 10 : xMax + 1) : xMax];
  let [y0, y1] = yDomain ?? [yMin, yMax === yMin ? (yLog ? yMax * 10 : yMax + 1) : yMax];
  if (!yDomain && !yLog) {
    const pad = (y1 - y0) * 0.06;
    y0 -= pad;
    y1 += pad;
  }
  const tx = (v: number) => {
    const t = xLog ? (Math.log10(Math.max(v, 1e-300)) - Math.log10(x0)) / (Math.log10(x1) - Math.log10(x0)) : (v - x0) / (x1 - x0 || 1);
    return M.l + t * (W - M.l - M.r);
  };
  const ty = (v: number) => {
    const t = yLog ? (Math.log10(Math.max(v, 1e-300)) - Math.log10(y0)) / (Math.log10(y1) - Math.log10(y0)) : (v - y0) / (y1 - y0 || 1);
    return H - M.b - t * (H - M.t - M.b);
  };
  const xt = xLog ? logTicks(x0, x1) : niceTicks(x0, x1, 5);
  const yt = yLog ? logTicks(y0, y1) : niceTicks(y0, y1, 4);
  const clipId = `${id}-clip`;

  const path = (s: Series) => {
    let d = "";
    let pen = false;
    for (let i = 0; i < s.x.length; i += 1) {
      const xv = s.x[i]!;
      const yv = s.y[i]!;
      if (!Number.isFinite(xv) || !Number.isFinite(yv) || (xLog && xv <= 0) || (yLog && yv <= 0)) {
        pen = false;
        continue;
      }
      d += `${pen ? "L" : "M"}${tx(xv).toFixed(1)},${ty(yv).toFixed(1)}`;
      pen = true;
    }
    return d;
  };

  return (
    <figure className="plot">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={title}
        onClick={
          onPick
            ? (e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const px = ((e.clientX - rect.left) / rect.width) * W;
                const t = (px - M.l) / (W - M.l - M.r);
                if (t < 0 || t > 1) return;
                onPick(xLog ? 10 ** (Math.log10(x0) + t * (Math.log10(x1) - Math.log10(x0))) : x0 + t * (x1 - x0));
              }
            : undefined
        }
        style={onPick ? { cursor: "crosshair" } : undefined}
      >
        <title>{title}</title>
        <defs>
          <clipPath id={clipId}>
            <rect x={M.l} y={M.t} width={W - M.l - M.r} height={H - M.t - M.b} />
          </clipPath>
        </defs>
        {yt.map((v) => (
          <g key={`y${v}`}>
            <line className="grid" x1={M.l} x2={W - M.r} y1={ty(v)} y2={ty(v)} />
            <text className="tick" x={M.l - 5} y={ty(v) + 3} textAnchor="end">
              {formatY(v)}
            </text>
          </g>
        ))}
        {xt.map((v) => (
          <g key={`x${v}`}>
            <line className="grid" x1={tx(v)} x2={tx(v)} y1={M.t} y2={H - M.b} />
            <text className="tick" x={tx(v)} y={H - M.b + 12} textAnchor="middle">
              {formatX(v)}
            </text>
          </g>
        ))}
        <line className="axis" x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} />
        <line className="axis" x1={M.l} x2={M.l} y1={M.t} y2={H - M.b} />
        <g clipPath={`url(#${clipId})`}>
          {polygons.map((p, i) => (
            <polygon key={i} points={p.points.map(([px, py]) => `${tx(px).toFixed(1)},${ty(py).toFixed(1)}`).join(" ")} fill={p.color} />
          ))}
          {hGuides.map((g, i) => (
            <g key={`h${i}`}>
              <line x1={M.l} x2={W - M.r} y1={ty(g.value)} y2={ty(g.value)} stroke={g.color ?? "var(--text-muted)"} strokeDasharray={g.dash ?? "4 3"} strokeWidth={1} />
              {g.label ? (
                <text className="guide" x={W - M.r - 3} y={ty(g.value) - 3} textAnchor="end" fill={g.color ?? "var(--text-muted)"}>
                  {g.label}
                </text>
              ) : null}
            </g>
          ))}
          {vGuides.map((g, i) => (
            <g key={`v${i}`}>
              <line x1={tx(g.value)} x2={tx(g.value)} y1={M.t} y2={H - M.b} stroke={g.color ?? "var(--text-muted)"} strokeDasharray={g.dash ?? "4 3"} strokeWidth={1} />
              {g.label ? (
                <text className="guide" x={tx(g.value) + 3} y={M.t + 9} fill={g.color ?? "var(--text-muted)"}>
                  {g.label}
                </text>
              ) : null}
            </g>
          ))}
          {series.map((s, i) =>
            s.stems ? (
              <g key={i}>
                {Array.from(s.x).map((xv, k) => (
                  <line key={k} x1={tx(xv)} x2={tx(xv)} y1={ty(Math.max(y0, 0) || y0)} y2={ty(s.y[k]!)} stroke={s.color ?? "var(--accent)"} strokeWidth={s.width ?? 2.2} strokeLinecap="round" />
                ))}
              </g>
            ) : (
              <g key={i}>
                {s.area ? <path d={`${path(s)}L${tx(s.x[s.x.length - 1]!)},${ty(Math.max(y0, 1e-300))}L${tx(s.x[0]!)},${ty(Math.max(y0, 1e-300))}Z`} fill={s.color ?? "var(--accent)"} fillOpacity={0.12} /> : null}
                <path d={path(s)} fill="none" stroke={s.color ?? "var(--accent)"} strokeWidth={s.width ?? 1.6} strokeDasharray={s.dash} strokeLinejoin="round" />
              </g>
            ),
          )}
          {children}
        </g>
        {marks.map((m, i) => (
          <g key={`m${i}`}>
            <circle cx={tx(m.x)} cy={ty(m.y)} r={m.r ?? 4} fill={m.color ?? "var(--signal)"} stroke="var(--bg-panel)" strokeWidth={1.5} />
            {m.label ? (
              <text className="guide" x={tx(m.x) + 7} y={ty(m.y) - 5} fill={m.color ?? "var(--signal)"}>
                {m.label}
              </text>
            ) : null}
          </g>
        ))}
        {xLabel ? (
          <text className="label" x={(M.l + W - M.r) / 2} y={H - 3} textAnchor="middle">
            {xLabel}
          </text>
        ) : null}
        {yLabel ? (
          <text className="label" transform={`translate(10 ${(M.t + H - M.b) / 2}) rotate(-90)`} textAnchor="middle">
            {yLabel}
          </text>
        ) : null}
      </svg>
      {legend ? (
        <figcaption className="legend">
          {series
            .filter((s) => s.label)
            .map((s, i) => (
              <span key={i}>
                <i style={{ background: s.color ?? "var(--accent)" }} />
                {s.label}
              </span>
            ))}
        </figcaption>
      ) : null}
    </figure>
  );
}
