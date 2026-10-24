import { useMemo, useState } from "react";
import { LinePlot } from "@lab-sc/components/ui/charts/LinePlot";
import { Slider, PanelNote, fmt } from "@lab-sc/components/ui/Controls";
import { STAGES, fmtW, heatBudget } from "@site/components/chapters/figures/cryoMath.js";

type Stage = { key: string; label: string; tK: number; power: number };

/** The share of each stage's cooling power the wiring takes. */
function shares(qubits: number, lines: number, perReadout: number) {
  const b = heatBudget(qubits, lines, perReadout);
  return { ...b, used: (STAGES as Stage[]).map((s) => ({ ...s, load: b.load[s.key] as number, share: (b.load[s.key] as number) / s.power })) };
}

/** Largest machine every stage can still cool, found by bisection on a log scale. */
function ceiling(lines: number, perReadout: number) {
  let lo = 1;
  let hi = 1e6;
  for (let i = 0; i < 60; i += 1) {
    const mid = Math.sqrt(lo * hi);
    if (shares(Math.round(mid), lines, perReadout).used.every((s) => s.share <= 1)) lo = mid;
    else hi = mid;
  }
  return Math.round(lo);
}

/**
 * Every qubit needs coaxial lines from room temperature, and every line
 * conducts heat onto each plate it passes. The plates' cooling power falls by
 * five orders of magnitude from 50 K to the mixing chamber, so the wiring,
 * not the chip, is what caps the size of a machine in one refrigerator.
 */
export function HeatPanel() {
  const [qubits, setQubits] = useState(100);
  const [lines, setLines] = useState(2);
  const [perReadout, setPerReadout] = useState(8);
  const s = shares(Math.round(qubits), lines, perReadout);
  const max = ceiling(lines, perReadout);
  const worst = s.used.reduce((a, b) => (b.share > a.share ? b : a));
  const ns = useMemo(() => Array.from({ length: 41 }, (_, i) => 10 ** (1 + i * 0.1)), []);
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Slider id="hb-q" label="Qubits" value={qubits} min={10} max={10000} log format={(v) => Math.round(v).toLocaleString("en")} onChange={setQubits} />
        <Slider id="hb-l" label="Control lines per qubit" value={lines} min={1} max={3} step={1} format={(v) => v.toFixed(0)} hint="Drive, and flux for a tunable qubit or coupler." onChange={setLines} />
        <Slider id="hb-r" label="Qubits per readout line" value={perReadout} min={1} max={16} step={1} format={(v) => v.toFixed(0)} hint="Frequency multiplexing: several resonators on one feedline." onChange={setPerReadout} />
        <p className="hint">
          {s.lines.toLocaleString("en")} coaxial lines. The tightest stage is the {worst.label.toLowerCase()} at {fmt.pct(worst.share, 0)} of
          its cooling power. With this wiring one refrigerator tops out near {max.toLocaleString("en")} qubits.
        </p>
      </div>
      <div className="sim-plots">
        <figure className="plot budget" aria-label="Share of each stage's cooling power the wiring uses">
          <figcaption className="eyebrow">Wiring load against cooling power, per stage</figcaption>
          <ul>
            {s.used.map((st) => (
              <li key={st.key} title={`${fmtW(st.load)} of ${fmtW(st.power)}`}>
                <span>{st.label}</span>
                <span className="b-track">
                  <i style={{ width: `${Math.min(100, Math.max(2, st.share * 100))}%`, background: st.share > 1 ? "var(--warn)" : "var(--cat-cryogenic)" }} />
                </span>
                <b className="num">{fmt.pct(st.share, 0)}</b>
              </li>
            ))}
          </ul>
        </figure>
        <LinePlot
          title="Share of the tightest stage's cooling power against machine size"
          xLabel="qubits"
          yLabel="share used"
          xLog
          yLog
          series={[{ x: ns, y: ns.map((n) => Math.max(...shares(Math.round(n), lines, perReadout).used.map((u) => u.share))), color: "var(--cat-cryogenic)", width: 1.8 }]}
          marks={[{ x: qubits, y: worst.share, label: "now" }]}
          hGuides={[{ value: 1, label: "full", color: "var(--warn)" }]}
        />
      </div>
      <PanelNote>Per-line loads and stage cooling powers are order-of-magnitude figures after Krinner et al. (2019), as in the chapter.</PanelNote>
    </div>
  );
}
