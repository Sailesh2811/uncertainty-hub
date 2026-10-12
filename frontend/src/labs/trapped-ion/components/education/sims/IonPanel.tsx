import { Readouts } from "@lab-ti/components/ui/Controls";
import { LinePlot } from "@lab-ti/components/ui/charts/LinePlot";
import { BlochSphere } from "@lab-ti/components/ui/charts/BlochSphere";
import { sim, useDerived, useSim } from "@lab-ti/systems/SimulationStore";
import { SPECIES } from "@lab-ti/data/species";
import { fmt } from "@lab-ti/components/ui/Controls";

/**
 * One ion in the chain: its species, mass and level structure, the qubit it
 * holds, its state as a Bloch vector, how much of each normal mode it carries,
 * and what its addressing beam does to its neighbors. The state is the
 * probability of the bright state, which is exactly what the ion glows with.
 */
export function IonPanel({ ionIndex }: { ionIndex: number }) {
  const s = useSim((x) => x);
  const d = useDerived();
  const c = d.chain;
  const i = Math.min(ionIndex, c.n - 1);
  const sp = SPECIES[c.speciesPerIon[i]!];
  const pBright = s.ionP[i] ?? 1;
  const mainSp = SPECIES[s.species];
  // Bloch z: up state is bright when the species' bright state is |1>.
  const pUp = sp.qubit.bright === "one" ? pBright : 1 - pBright;
  const z = 2 * pUp - 1;
  const bloch: [number, number, number] = [Math.sqrt(Math.max(0, 1 - z * z)), 0, z];
  const part = Array.from({ length: c.n }, (_, m) => {
    const e = c.axial.vectors[i * c.n + m]!;
    return e * e;
  });
  const nbRel = s.gate.nbar;
  const neighbors = [i - 1, i + 1].filter((k) => k >= 0 && k < c.n);
  const spacing = (k: number) => Math.hypot(c.zM[i]! - c.zM[k]!, c.xM[i]! - c.xM[k]!);
  const w = s.noise.beamWaist;
  const set = (p: number) => {
    const next = s.ionP.slice();
    next[i] = p;
    sim.set({ ionP: next });
  };
  return (
    <div className="ion-panel">
      <Readouts
        items={[
          { label: "Species", value: sp.symbol, note: sp.role === "coolant" ? "The coolant ion of a mixed chain." : sp.why },
          { label: "Mass", value: `${sp.massAmu.toFixed(3)} amu` },
          { label: "Qubit", value: sp.qubit.kind, note: `${sp.qubit.zero} and ${sp.qubit.one}.` },
          { label: "Axial position", value: `${(c.zM[i]! * 1e6).toFixed(2)} µm` },
          { label: "Lamb-Dicke parameter, centre of mass", value: (c.etaAxial[i * c.n] ?? 0).toFixed(3) },
        ]}
      />
      <div className="bloch-row">
        <BlochSphere vector={bloch} label={`State of ion ${i + 1}: probability of the bright state ${(pBright * 100).toFixed(0)} percent.`} />
        <div>
          <p className="hint">Probability of the bright state: {(pBright * 100).toFixed(0)} %. This is how brightly the ion glows.</p>
          <div className="btn-row">
            <button type="button" onClick={() => set(1)}>Bright</button>
            <button type="button" onClick={() => set(0)}>Dark</button>
            <button type="button" onClick={() => set(0.5)}>Equal superposition</button>
          </div>
        </div>
      </div>
      <LinePlot
        title="Share of each axial normal mode that this ion carries"
        xLabel="mode number"
        yLabel="participation"
        series={[{ x: part.map((_, m) => m + 1), y: part, stems: true, color: "var(--cat-ion)", width: 4 }]}
        yDomain={[0, 1]}
        formatX={(v) => (Number.isInteger(v) ? String(v) : "")}
        height={130}
      />
      <Readouts
        items={[
          { label: "Motional occupation in the centre-of-mass mode", value: (nbRel * part[0]! * c.n).toFixed(2), note: "Mean phonon number weighted by this ion's share of the mode." },
          ...neighbors.map((k) => ({
            label: `Addressing beam on this ion, light on ion ${k + 1}`,
            value: fmt.pct(Math.exp(-2 * (spacing(k) / w) ** 2), 3),
            note: `Intensity at ${(spacing(k) * 1e6).toFixed(1)} µm for a ${(w * 1e6).toFixed(1)} µm waist.`,
          })),
        ]}
      />
      {mainSp.id !== sp.id ? <p className="hint">This is the coolant ion. Its lasers leave the qubit ions' levels alone.</p> : null}
    </div>
  );
}
