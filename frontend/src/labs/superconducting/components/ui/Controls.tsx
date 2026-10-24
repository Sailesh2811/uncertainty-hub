import type { ReactNode } from "react";
import { Quantities } from "./Quantities";
import type { Quantity } from "@lab-sc/data/schema";

/**
 * The controls the simulation panels share: sliders that can be linear or
 * logarithmic, segmented choices, toggles, and a block of computed readouts.
 * Every one of them changes a computation that visibly changes a chart or the
 * scene.
 */

const TICKS = 1000;

export function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  log,
  format,
  hint,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  log?: boolean;
  format: (v: number) => string;
  hint?: string;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const toTick = (v: number) => {
    const c = Math.min(Math.max(v, min), max);
    return log ? Math.round((Math.log(c / min) / Math.log(max / min)) * TICKS) : c;
  };
  const fromTick = (t: number) => (log ? min * (max / min) ** (t / TICKS) : t);
  return (
    <div className="ctl">
      <label htmlFor={id}>
        <span>{label}</span>
        <b className="num">{format(value)}</b>
      </label>
      <input
        id={id}
        type="range"
        min={log ? 0 : min}
        max={log ? TICKS : max}
        step={log ? 1 : (step ?? (max - min) / 400)}
        value={toTick(value)}
        disabled={disabled}
        aria-valuetext={format(value)}
        onChange={(e) => onChange(fromTick(Number(e.target.value)))}
      />
      {hint ? <small>{hint}</small> : null}
    </div>
  );
}

export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string; title?: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="ctl seg" role="group" aria-label={label}>
      <span className="eyebrow">{label}</span>
      <div>
        {options.map((o) => (
          <button key={String(o.id)} type="button" aria-pressed={value === o.id} title={o.title} onClick={() => onChange(o.id)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="ctl toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

/** Computed numbers, each carrying the `computed` badge. */
export function Readouts({ items }: { items: { label: string; value: string; unit?: string; note?: string }[] }) {
  const q: Quantity[] = items.map((i) => ({ ...i, class: "computed" }));
  return <Quantities items={q} />;
}

export function PanelNote({ children }: { children: ReactNode }) {
  return <p className="panel-note">{children}</p>;
}

/** Formatters shared by panels. */
export const fmt = {
  hz: (v: number) => (Math.abs(v) >= 1e6 ? `${(v / 1e6).toFixed(2)} MHz` : Math.abs(v) >= 1e3 ? `${(v / 1e3).toFixed(1)} kHz` : `${v.toFixed(0)} Hz`),
  mhz: (v: number) => `${(v / 1e6).toFixed(3)} MHz`,
  us: (v: number) => (v >= 1e-3 ? `${(v * 1e3).toFixed(2)} ms` : `${(v * 1e6).toFixed(1)} µs`),
  sci: (v: number, digits = 2) => (v === 0 ? "0" : v.toExponential(digits).replace("e+", "e")),
  pct: (v: number, digits = 2) => `${(v * 100).toFixed(digits)} %`,
  num: (v: number, digits = 2) => (Math.abs(v) >= 1000 ? v.toFixed(0) : v.toFixed(digits)),
};
