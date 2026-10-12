import { useMemo, useState } from "react";
import { LinePlot } from "@lab-na/components/ui/charts/LinePlot";
import { Slider, Segmented, Readouts, PanelNote, fmt } from "@lab-na/components/ui/Controls";
import { sim, useDerived, useSim } from "../../../systems/SimulationStore";
import { usePhysics } from "@lab-na/hooks/usePhysics";
import { ANALOG } from "@lab-na/config/defaults";
import { TWO_PI } from "@lab-na/physics/constants";
import { blockadeRadius } from "@lab-na/physics/rydberg";
import { preset, type PresetId, type Schedule } from "@lab-na/physics/analog";
import { PulseEditor } from "./PulseEditor";
import { Heatmap } from "./Heatmap";

/**
 * Analog mode: no gates, just a programmed Ω(t) and Δ(t) acting on the whole
 * array, so the array simulates a spin model. A slow sweep of the detuning
 * from negative to positive takes the atoms from all-ground to the ordered
 * state with every other atom excited (Z2 order); for a general graph it
 * finds a maximum independent set with high probability. The system is solved
 * exactly in the worker and then measured shot by shot.
 */
type Geometry = "line" | "ring" | "square";

export function AnalogPanel() {
  const s = useSim((x) => x);
  const d = useDerived();
  const a = s.analog;
  const [geometry, setGeometry] = useState<Geometry>("line");
  const [size, setSize] = useState<number>(ANALOG.atoms);
  const [ratio, setRatio] = useState(1.4);
  const [mode, setMode] = useState<"blockade" | "full">("blockade");
  const omega = TWO_PI * a.omegaHz;
  const delta = a.deltaOverOmega * omega;
  const T = a.durationUs * 1e-6;
  const rb = blockadeRadius(d.rydberg.c6, omega);
  const spacing = rb / ratio;
  const atoms = geometry === "square" ? Math.min(Math.round(Math.sqrt(size)), 4) ** 2 : Math.min(size, 20);
  const lattice = useMemo(
    () => (geometry === "line" ? { kind: "line" as const, rows: 1, cols: atoms, spacing } : geometry === "ring" ? { kind: "ring" as const, rows: atoms, cols: 1, spacing } : { kind: "square" as const, rows: Math.sqrt(atoms), cols: Math.sqrt(atoms), spacing }),
    [geometry, atoms, spacing],
  );
  const base: Schedule = useMemo(() => preset(a.preset === "custom" ? "z2" : (a.preset as PresetId), omega, delta, T), [a.preset, omega, delta, T]);
  const schedule: Schedule = a.preset === "custom" && a.custom ? a.custom : base;
  const args = { lattice, c6: d.rydberg.c6, mode: mode === "full" && atoms > 12 ? ("blockade" as const) : mode, blockadeRadius: rb, schedule, samples: 100, shots: a.shots, seed: s.loading.seed };
  const { data, pending, progress } = usePhysics("analog", args, [JSON.stringify(args)], 300);
  const t = data ? Array.from(data.t, (v) => v * 1e6) : [];
  const top = data?.outcomes.slice(0, 8) ?? [];
  const rows = data ? data.samples + 1 : 0;
  const peakOmega = Math.max(...schedule.omega, omega);
  const peakDelta = Math.max(...schedule.delta.map(Math.abs), delta);
  const presets: { id: PresetId | "custom"; label: string; title: string }[] = [
    { id: "z2", label: "Z2 sweep", title: "Ramp Ω, sweep Δ, ramp Ω down" },
    { id: "adiabatic-mis", label: "Independent set", title: "The same sweep, judged by the maximum independent set" },
    { id: "quench", label: "Quench", title: "Jump to resonance and watch the revivals" },
    { id: "rabi", label: "Rabi", title: "Constant drive" },
    { id: "custom", label: "Custom", title: "Your own pulse" },
  ];
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Segmented label="Program" value={a.preset} options={presets} onChange={(p) => sim.set({ analog: { preset: p, custom: p === "custom" ? (a.custom ?? base) : a.custom } })} />
        <Segmented label="Geometry" value={geometry} options={[{ id: "line", label: "Chain" }, { id: "ring", label: "Ring" }, { id: "square", label: "Square" }]} onChange={setGeometry} />
        <Slider id="an" label="Atoms" value={size} min={4} max={20} step={1} format={(v) => String(geometry === "square" ? Math.min(Math.round(Math.sqrt(v)), 4) ** 2 : Math.round(v))} onChange={(v) => setSize(Math.round(v))} hint="Odd chains have one Z2 ground state; even chains have several maximum sets, so their Z2 order stays low. Above 16 atoms the solve takes several seconds." />
        <Slider id="ao" label="Peak Rabi frequency" value={a.omegaHz} min={ANALOG.omegaRangeHz[0]} max={ANALOG.omegaRangeHz[1]} log format={fmt.hz} onChange={(v) => sim.set({ analog: { omegaHz: v } })} />
        <Slider id="ad" label="Detuning sweep reaches" value={a.deltaOverOmega} min={ANALOG.deltaRange[0]} max={ANALOG.deltaRange[1]} step={0.1} format={(v) => `±${v.toFixed(1)} Ω`} onChange={(v) => sim.set({ analog: { deltaOverOmega: v } })} />
        <Slider id="at" label="Duration" value={a.durationUs} min={ANALOG.durationRangeUs[0]} max={ANALOG.durationRangeUs[1]} step={0.1} format={(v) => `${v.toFixed(1)} µs`} onChange={(v) => sim.set({ analog: { durationUs: v } })} hint="Slower sweeps follow the ground state more closely." />
        <Slider id="ar" label="R_b over spacing" value={ratio} min={0.8} max={3} step={0.05} format={(v) => v.toFixed(2)} onChange={setRatio} hint={`Spacing ${(spacing * 1e6).toFixed(1)} µm. Between 1 and 2 only nearest neighbors are blockaded; the Z2 phase lives there.`} />
        <Segmented label="Interaction" value={mode} options={[{ id: "blockade", label: "Blockade basis" }, { id: "full", label: "Full interaction", title: "Up to 12 atoms" }]} onChange={setMode} />
        <Slider id="ash" label="Shots" value={a.shots} min={50} max={2000} log format={(v) => String(Math.round(v))} onChange={(v) => sim.set({ analog: { shots: Math.round(v) } })} />
        {a.preset === "custom" ? <PulseEditor schedule={schedule} omegaMax={peakOmega} deltaMax={peakDelta} onChange={(c) => sim.set({ analog: { custom: c } })} /> : null}
        <Readouts
          items={[
            { label: "States in the basis", value: data ? String(data.dim) : "...", note: pending ? `Solving, ${Math.round(progress * 100)} %` : undefined },
            { label: "Final Z2 order", value: data ? (data.z2[data.z2.length - 1]!).toFixed(2) : "...", note: "1 means perfect alternating order, 0 means none. Normalized by the larger sublattice." },
            { label: "Maximum independent set", value: data?.mis ? `${data.mis.size} atoms, ${data.mis.count} ways` : "...", note: data?.mis ? `Out of ${data.mis.independentSets} allowed configurations.` : undefined },
            { label: "Chance of a maximum set", value: data ? fmt.pct(data.misProbability, 1) : "...", note: data ? `Mean measured size over the maximum: ${data.approximationRatio.toFixed(3)}.` : undefined },
            { label: "Norm of the state", value: data ? Math.max(...Array.from(data.norm)).toFixed(6) : "...", note: "Should stay 1." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="The program: Rabi frequency and detuning"
          xLabel="time (µs)"
          yLabel="MHz (2π ×)"
          series={[
            { x: schedule.t.map((v) => v * 1e6), y: schedule.omega.map((v) => v / (TWO_PI * 1e6)), color: "var(--cat-laser)", width: 1.8, label: "Ω" },
            { x: schedule.t.map((v) => v * 1e6), y: schedule.delta.map((v) => v / (TWO_PI * 1e6)), color: "var(--cat-atom)", width: 1.8, label: "Δ" },
          ]}
          legend
        />
        <LinePlot title="Z2 order against time" xLabel="time (µs)" yLabel="Z2 order" yDomain={[0, 1]} series={[{ x: t, y: data ? Array.from(data.z2) : [], color: "var(--accent)", width: 1.8 }]} />
        <LinePlot title="Mean number of Rydberg atoms" xLabel="time (µs)" yLabel="excitations" series={[{ x: t, y: data ? Array.from(data.meanExcitations) : [], color: "var(--warn)", width: 1.8 }]} />
        {data && rows > 1 ? (
          <div className="holo-row">
            <Heatmap values={data.density} width={data.atoms} height={rows} label="Rydberg probability of each atom (columns) against time (rows, downwards)" min={0} max={1} />
            <p className="hint">Rydberg probability of each atom (across) against time (down). In the Z2 phase the columns alternate.</p>
          </div>
        ) : null}
        <figure className="plot histogram" aria-label="Measured bitstrings">
          <figcaption className="eyebrow">Most frequent outcomes (1 = Rydberg), {a.shots} shots</figcaption>
          <ul>
            {top.map((o) => (
              <li key={o.bits} title={o.independent ? "An independent set" : "Violates the blockade"}>
                <span className="num">{o.bits}</span>
                <span className="b-track"><i style={{ width: `${o.probability * 100}%`, background: o.independent ? undefined : "var(--warn)" }} /></span>
                <b className="num">{(o.probability * 100).toFixed(1)} %</b>
              </li>
            ))}
          </ul>
        </figure>
      </div>
      <PanelNote>
        Exact solution of the Rydberg Hamiltonian for up to 20 atoms, with perfect control and no decay or
        motion. Simplified model: the blockade basis forbids pairs inside R_b outright, the full interaction uses C6 / r⁶
        for every pair. Real experiments see slower sweeps limited by decay, and detection errors on top.
      </PanelNote>
    </div>
  );
}
