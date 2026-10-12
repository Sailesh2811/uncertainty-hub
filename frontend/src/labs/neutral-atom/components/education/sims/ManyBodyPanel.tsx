import { useMemo, useState } from "react";
import { LinePlot } from "@lab-na/components/ui/charts/LinePlot";
import { Slider, Segmented, Readouts, PanelNote, fmt } from "@lab-na/components/ui/Controls";
import { sim, useDerived, useSim } from "../../../systems/SimulationStore";
import { usePhysics } from "@lab-na/hooks/usePhysics";
import { TWO_PI } from "@lab-na/physics/constants";

/**
 * Many atoms driven together. The Hamiltonian has a Rabi term on every atom
 * and a van der Waals shift on every pair; the panel solves it exactly in a
 * Web Worker for up to 20 atoms (the blockade basis keeps only the states
 * that obey the constraint, a Fibonacci-sized subspace for a chain). Atoms
 * inside one blockade radius act as a single superatom whose Rabi frequency
 * is sqrt(N) times larger.
 */
export function ManyBodyPanel() {
  const s = useSim((x) => x);
  const d = useDerived();
  const [count, setCount] = useState(6);
  const [mode, setMode] = useState<"blockade" | "full">("blockade");
  const [durationUs, setDurationUs] = useState(1.2);
  const [frame, setFrame] = useState(0);
  const lattice = d.lattice;
  // The atoms nearest the centre of the array, or the user's selection.
  const atoms = useMemo(() => {
    if (s.selection.length >= 2) return s.selection.slice(0, 20);
    const order = Array.from({ length: lattice.n }, (_, i) => i).sort((a, b) => Math.hypot(lattice.x[a]!, lattice.y[a]!, lattice.z[a]!) - Math.hypot(lattice.x[b]!, lattice.y[b]!, lattice.z[b]!));
    return order.slice(0, Math.min(count, lattice.n)).sort((a, b) => a - b);
  }, [s.selection, lattice, count]);
  const n = atoms.length;
  const effectiveMode = mode === "full" && n > 14 ? "blockade" : mode;
  const omega = d.rydberg.omega;
  const spec = { kind: s.array.kind, rows: s.array.rows, cols: s.array.cols, spacing: s.array.spacingM, layers: s.array.layers };
  const args = { lattice: spec, atoms, c6: d.rydberg.c6, mode: effectiveMode, blockadeRadius: d.rydberg.blockadeRadiusM, omega, delta: s.rydberg.deltaOverOmega * omega, duration: durationUs * 1e-6, samples: 120 };
  const { data, pending, progress } = usePhysics("manyBodyRun", args, [JSON.stringify(args)], 200);
  const spectrumArgs = n <= 8 ? { lattice: spec, atoms, c6: d.rydberg.c6, mode: "full" as const, blockadeRadius: d.rydberg.blockadeRadiusM, omega, detuningOverOmega: Array.from({ length: 41 }, (_, i) => -4 + (i / 40) * 8), levels: 6 } : null;
  const { data: spectrum } = usePhysics("spectrum", spectrumArgs, [JSON.stringify(spectrumArgs)], 250);
  // Are all atoms within one blockade radius of each other? Then sqrt(N) applies.
  const cluster = useMemo(() => {
    let max = 0;
    for (const a of atoms) for (const b of atoms) max = Math.max(max, Math.hypot(lattice.x[a]! - lattice.x[b]!, lattice.y[a]! - lattice.y[b]!, lattice.z[a]! - lattice.z[b]!));
    return max < d.rydberg.blockadeRadiusM;
  }, [atoms, lattice, d.rydberg.blockadeRadiusM]);
  const t = data ? Array.from(data.t, (v) => v * 1e6) : [];
  const show = (i: number) => {
    setFrame(i);
    if (!data) return;
    const full = new Array<number>(lattice.n).fill(0);
    atoms.forEach((site, k) => (full[site] = data.density[i * data.atoms + k]!));
    sim.set({ density: full });
  };
  const collective = data ? Array.from(data.t, (tt) => Math.cos((Math.sqrt(n) * omega * tt) / 2) ** 2) : [];
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Slider id="mbn" label="Atoms" value={count} min={2} max={20} step={1} format={(v) => String(Math.round(v))} onChange={(v) => setCount(Math.round(v))} hint={s.selection.length >= 2 ? "Using the atoms you selected in the scene." : "The atoms nearest the centre of the array."} />
        <Segmented label="Interaction" value={mode} options={[{ id: "blockade", label: "Blockade basis", title: "Only states where no two excited atoms are inside R_b" }, { id: "full", label: "Full interaction", title: "All 2ⁿ states, up to 14 atoms" }]} onChange={setMode} />
        <Slider id="mbo" label="Rabi frequency Ω" value={s.rydberg.omegaHz} min={0.5e6} max={20e6} log format={fmt.hz} onChange={(v) => sim.set({ rydberg: { omegaHz: v } })} />
        <Slider id="mbd" label="Detuning Δ" value={s.rydberg.deltaOverOmega} min={-4} max={4} step={0.05} format={(v) => `${v.toFixed(2)} Ω`} onChange={(v) => sim.set({ rydberg: { deltaOverOmega: v } })} />
        <Slider id="mbt" label="Duration" value={durationUs} min={0.2} max={6} step={0.05} format={(v) => `${v.toFixed(2)} µs`} onChange={setDurationUs} />
        <Slider id="mbs" label="Show in the scene at time" value={frame} min={0} max={120} step={1} format={(v) => (data ? `${(data.t[Math.round(v)]! * 1e6).toFixed(2)} µs` : "...")} onChange={(v) => show(Math.round(v))} hint="The scene shades each atom by its Rydberg probability." />
        <Readouts
          items={[
            { label: "States in the basis", value: data ? String(data.dim) : "...", note: effectiveMode === "blockade" ? "Excitations closer than R_b are removed. For a chain this is a Fibonacci number." : `All 2^${n}.` },
            { label: "Blockade radius", value: `${(d.rydberg.blockadeRadiusM * 1e6).toFixed(2)} µm`, note: cluster ? `All ${n} atoms fit inside it: one superatom.` : "The atoms are not all inside one radius." },
            { label: "Collective Rabi frequency", value: cluster ? fmt.hz((Math.sqrt(n) * omega) / TWO_PI) : "n/a", note: cluster ? `√${n} × Ω` : "Only for a fully blockaded cluster." },
            { label: "Time steps", value: data ? `${data.steps}${data.capped ? " (capped)" : ""}` : "...", note: pending ? `Solving, ${Math.round(progress * 100)} %` : "Chebyshev propagator, norm conserved to machine precision." },
            { label: "Final Rydberg probability, mean per atom", value: data ? fmt.pct(data.meanExcitations[data.meanExcitations.length - 1]! / n, 1) : "..." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Probability that all atoms are in the ground state"
          xLabel="time (µs)"
          yLabel="P(all ground)"
          yDomain={[0, 1]}
          series={[
            { x: t, y: data ? Array.from(data.ground) : [], color: "var(--cat-atom)", width: 1.8, label: "exact" },
            ...(cluster && s.rydberg.deltaOverOmega === 0 ? [{ x: t, y: collective, color: "var(--signal)", dash: "5 3", label: "cos²(√N Ωt/2)" }] : []),
          ]}
          vGuides={[{ value: t[frame] ?? 0, color: "var(--text-faint)" }]}
          legend
        />
        <LinePlot
          title="Mean number of Rydberg atoms"
          xLabel="time (µs)"
          yLabel="excitations"
          series={[{ x: t, y: data ? Array.from(data.meanExcitations) : [], color: "var(--cat-laser)", width: 1.8 }]}
        />
        <LinePlot
          title="Lowest energy levels against detuning (up to 8 atoms)"
          xLabel="Δ / Ω"
          yLabel="energy / ħΩ"
          series={
            spectrum
              ? Array.from({ length: spectrum.energies.length ? spectrum.energies[0]!.length : 0 }, (_, lvl) => ({
                  x: Array.from(spectrum.delta),
                  y: spectrum.energies.map((row) => row[lvl] ?? NaN),
                  color: ["var(--cat-atom)", "var(--cat-laser)", "var(--warn)", "var(--cat-control)", "var(--readout)", "var(--accent)"][lvl % 6],
                }))
              : []
          }
        />
        <p className="hint">
          Without interactions, N atoms oscillate at Ω. Inside one blockade radius only one excitation is allowed, so the
          cluster oscillates between "all ground" and one shared excitation at √N Ω. The spectrum shows the gap that an
          adiabatic sweep has to stay below.
        </p>
      </div>
      <PanelNote>
        Exact state-vector solution, not an approximation of the dynamics. Simplified model of the physics: a two-level
        atom per site, the van der Waals shift only, no motion, no decay, and a perfect drive that is uniform over the atoms.
      </PanelNote>
    </div>
  );
}
