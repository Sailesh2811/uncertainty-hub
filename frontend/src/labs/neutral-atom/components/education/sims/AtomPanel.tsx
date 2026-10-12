import { Readouts, fmt } from "@lab-na/components/ui/Controls";
import { LinePlot } from "@lab-na/components/ui/charts/LinePlot";
import { BlochSphere } from "@lab-na/components/ui/charts/BlochSphere";
import { sim, useDerived, useSim } from "../../../systems/SimulationStore";
import { SPECIES } from "@lab-na/data/atoms";
import { ATOMS } from "@lab-na/config/defaults";
import { orbitRadius, groundOrbitRadius } from "@lab-na/physics/rydberg";

/**
 * One trapped atom of the array: its species and qubit, whether the site is
 * occupied, its state as a Bloch vector (the probability that it is in the
 * upper qubit state, which is how bright it appears in the scene), how it
 * moves in its tweezer, what its neighbors are, and how large it is when
 * excited. The Rydberg orbit is drawn against the trap in the log-scale plot.
 */
export function AtomPanel() {
  const s = useSim((x) => x);
  const d = useDerived();
  const lattice = d.lattice;
  const i = Math.min(s.selectedAtom ?? 0, lattice.n - 1);
  const sp = SPECIES[s.atom];
  const atom = ATOMS[s.atom];
  const present = d.occupancy[i] === 1;
  const pUp = s.atomP[i] ?? 1;
  const z = 2 * pUp - 1;
  const bloch: [number, number, number] = [Math.sqrt(Math.max(0, 1 - z * z)), 0, z];
  const tw = d.tweezer;
  // Nearest neighbors.
  const dist = (k: number) => Math.hypot(lattice.x[i]! - lattice.x[k]!, lattice.y[i]! - lattice.y[k]!, lattice.z[i]! - lattice.z[k]!);
  const neighbors = Array.from({ length: lattice.n }, (_, k) => k)
    .filter((k) => k !== i)
    .sort((a, b) => dist(a) - dist(b))
    .slice(0, 3);
  const waist = 1.2e-6;
  const set = (p: number) => {
    const next = s.atomP.slice();
    for (let k = next.length; k < lattice.n; k += 1) next[k] = 1;
    next[i] = p;
    sim.set({ atomP: next });
  };
  const rOrbit = orbitRadius(atom, s.rydberg.n);
  const rGround = groundOrbitRadius(atom);
  // Size scale: orbit radius against the trap waist, in nm on a log axis.
  const sizes = [
    { label: "ground atom", nm: rGround * 1e9 },
    { label: "Rydberg orbit", nm: rOrbit * 1e9 },
    { label: "tweezer waist", nm: s.tweezer.waistM * 1e9 },
    { label: "site spacing", nm: s.array.spacingM * 1e9 },
    { label: "blockade radius", nm: d.rydberg.blockadeRadiusM * 1e9 },
  ];
  return (
    <div className="ion-panel">
      <Readouts
        items={[
          { label: "Atom", value: `${sp.symbol}, site ${i + 1} of ${lattice.n}`, note: present ? "This site holds an atom." : "This site is empty after loading." },
          { label: "Mass", value: `${sp.massAmu.toFixed(3)} amu` },
          { label: "Qubit", value: sp.qubit.kind, note: `${sp.qubit.zero} and ${sp.qubit.one}.` },
          { label: "Position", value: `${(lattice.x[i]! * 1e6).toFixed(1)}, ${(lattice.y[i]! * 1e6).toFixed(1)} µm`, note: "Measured from the centre of the array." },
          { label: "Trap frequencies", value: `${(tw.frequencyRHz / 1e3).toFixed(0)} kHz radial, ${(tw.frequencyZHz / 1e3).toFixed(0)} kHz axial`, note: `At ${(s.tweezer.depthK * 1e3).toFixed(2)} mK depth.` },
        ]}
      />
      <div className="bloch-row">
        <BlochSphere vector={bloch} label={`State of atom ${i + 1}: probability of the upper qubit state ${(pUp * 100).toFixed(0)} percent.`} />
        <div>
          <p className="hint">Probability of the upper state: {(pUp * 100).toFixed(0)} %. This is how brightly the atom is drawn.</p>
          <div className="btn-row">
            <button type="button" onClick={() => set(1)}>Upper</button>
            <button type="button" onClick={() => set(0)}>Lower</button>
            <button type="button" onClick={() => set(0.5)}>Equal superposition</button>
          </div>
        </div>
      </div>
      <LinePlot
        title="Sizes on a log scale: the Rydberg orbit is hundreds of times the ground atom"
        xLabel="item (index)"
        yLabel="size (nm)"
        yLog
        series={[{ x: sizes.map((_, k) => k + 1), y: sizes.map((v) => v.nm), stems: true, color: "var(--cat-atom)", width: 5 }]}
        formatX={(v) => sizes[Math.round(v) - 1]?.label.split(" ")[0] ?? ""}
        height={140}
      />
      <Readouts
        items={[
          { label: "Rydberg orbit radius", value: `${(rOrbit * 1e9).toFixed(0)} nm`, note: `n = ${s.rydberg.n}. Ground state ${(rGround * 1e9).toFixed(2)} nm.` },
          ...neighbors.map((k) => ({
            label: `Neighbor at site ${k + 1}`,
            value: `${(dist(k) * 1e6).toFixed(2)} µm`,
            note: `Addressing light leaking onto it: ${fmt.pct(Math.exp(-2 * (dist(k) / waist) ** 2), 4)} for a ${(waist * 1e6).toFixed(1)} µm waist. Blockade shift: ${fmt.hz(d.rydberg.c6 / dist(k) ** 6 / (2 * Math.PI))}.`,
          })),
        ]}
      />
    </div>
  );
}
