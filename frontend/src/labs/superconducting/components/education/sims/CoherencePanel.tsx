import { useMemo, useState } from "react";
import { LinePlot } from "@lab-sc/components/ui/charts/LinePlot";
import { Slider, Toggle, Readouts, PanelNote, fmt } from "@lab-sc/components/ui/Controls";
import { combineT1, dielectricT1Us, purcellT1Us } from "@site/components/chapters/figures/scMath.js";
import { excitedPopulation } from "@site/components/chapters/figures/cryoMath.js";

const G_MHZ = 100;
const DELTA_MHZ = 1500;
const KAPPA_MHZ = 2;

const us = (v: number) => (v >= 1000 ? `${(v / 1e3).toFixed(2)} ms` : `${v.toFixed(0)} µs`);

/**
 * A T1 budget. Energy leaves the qubit through several independent doors,
 * and rates add: the dielectric loss of the surfaces (set by the internal
 * quality factor), decay through the readout resonator (Purcell), and a lump
 * for everything else (two-level defects, quasiparticles, radiation). The
 * mixing chamber temperature sets a separate floor: the excited population
 * the qubit starts in before any gate.
 */
export function CoherencePanel() {
  const [q, setQ] = useState(2e6);
  const [f, setF] = useState(5);
  const [filter, setFilter] = useState(true);
  const [other, setOther] = useState(800);
  const [tMk, setTMk] = useState(15);
  const tDiel = dielectricT1Us(q, f);
  const tPurcell = purcellT1Us(G_MHZ, DELTA_MHZ, KAPPA_MHZ, filter ? 30 : 1);
  const t1 = combineT1(tDiel, tPurcell, other);
  const pop = excitedPopulation(f, tMk / 1000);
  const qs = useMemo(() => Array.from({ length: 41 }, (_, i) => 10 ** (5 + i * (2.3 / 40))), []);
  const limit = Math.min(tDiel, tPurcell, other);
  const which = limit === tDiel ? "surface loss" : limit === tPurcell ? "the readout resonator" : "the other channels";
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Slider id="t1-q" label="Internal quality factor" value={q} min={1e5} max={2e7} log format={(v) => fmt.sci(v, 1)} hint="Set by the materials and the cleanliness of every surface the field touches." onChange={setQ} />
        <Slider id="t1-f" label="Qubit frequency" value={f} min={3.5} max={7} format={(v) => `${v.toFixed(2)} GHz`} onChange={setF} />
        <Slider id="t1-o" label="Everything else" value={other} min={50} max={5000} log format={us} hint="Two-level defects, quasiparticles, stray radiation, as one T1." onChange={setOther} />
        <Toggle label="Purcell filter" checked={filter} onChange={setFilter} />
        <Slider id="t1-t" label="Mixing chamber temperature" value={tMk} min={8} max={120} format={(v) => `${v.toFixed(0)} mK`} onChange={setTMk} />
      </div>
      <div className="sim-plots">
        <Readouts
          items={[
            { label: "Dielectric T1", value: us(tDiel) },
            { label: "Purcell T1", value: us(tPurcell), note: `g ${G_MHZ} MHz, detuning ${DELTA_MHZ / 1000} GHz, κ ${KAPPA_MHZ} MHz.` },
            { label: "Combined T1", value: us(t1), note: `Limited mostly by ${which}.` },
            { label: "Thermal excited population", value: fmt.pct(pop, pop < 1e-3 ? 3 : 2), note: "The qubit is in 1 this often before anything is done to it." },
          ]}
        />
        <LinePlot
          title="Combined T1 against internal quality factor"
          xLabel="internal quality factor"
          yLabel="T1 (µs)"
          xLog
          yLog
          series={[
            { x: qs, y: qs.map((v) => combineT1(dielectricT1Us(v, f), tPurcell, other)), color: "var(--cat-quantum)", width: 1.8, label: "combined" },
            { x: qs, y: qs.map((v) => dielectricT1Us(v, f)), color: "var(--text-muted)", width: 1.2, dash: "4 3", label: "dielectric alone" },
          ]}
          marks={[{ x: q, y: t1, label: "now" }]}
          legend
        />
        <p className="hint">Improving the materials pays only until another door is the widest one; past that the curve goes flat.</p>
      </div>
      <PanelNote>Rates add (1/T1 is a sum). Each channel is the chapter's closed form; the "everything else" lump is a slider, not a model.</PanelNote>
    </div>
  );
}
