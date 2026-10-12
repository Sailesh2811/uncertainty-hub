import { useMemo, useState } from "react";
import { LinePlot } from "@lab-na/components/ui/charts/LinePlot";
import { BlochSphere } from "@lab-na/components/ui/charts/BlochSphere";
import { Slider, Segmented, Readouts, PanelNote, fmt } from "@lab-na/components/ui/Controls";
import { sim, useDerived, useSim } from "../../../systems/SimulationStore";
import { usePhysics } from "@lab-na/hooks/usePhysics";
import { TWO_PI } from "@lab-na/physics/constants";

/**
 * The Rydberg CZ gate. Two atoms are driven with a laser pulse that takes a
 * lone atom through a full 2π rotation (it returns to the ground state with a
 * phase of -1 on that atom) but, because of the blockade, takes a pair
 * through a different path. The result is a conditional phase of π on the
 * state where both atoms start in the qubit state coupled to the Rydberg
 * level. Two protocols: the textbook three-pulse sequence (π, 2π, π) and a
 * time-optimal single pulse with a smooth phase, found by numerical
 * optimization in the code. Neither works perfectly: the blockade is finite
 * and the Rydberg state decays.
 */
export function RydbergGatePanel() {
  const s = useSim((x) => x);
  const d = useDerived();
  const r = s.rydberg;
  const [controls, setControls] = useState(2);
  const [finite, setFinite] = useState(true);
  const gamma = 1 / d.rydberg.lifetime.total;
  const ratio = d.rydberg.blockadeRatio;
  const args = { protocol: r.protocol, omegaHz: r.omegaHz, blockadeRatio: ratio, gammaPerS: gamma };
  const { data } = usePhysics("gateTrajectory", args, [JSON.stringify(args)], 40);
  const ratios = useMemo(() => Array.from({ length: 41 }, (_, i) => 10 ** (0 + (i / 40) * 3)), []);
  const scanArgs = { omegaHz: r.omegaHz, ratios, gammaPerS: gamma };
  const { data: scan } = usePhysics("gateScan", scanArgs, [JSON.stringify(scanArgs)], 150);
  const starArgs = { controls, omegaHz: r.omegaHz, blockadeRadiusM: d.rydberg.blockadeRadiusM, finite, c6: d.rydberg.c6 };
  const { data: star, pending: starPending } = usePhysics("starGate", starArgs, [JSON.stringify(starArgs)], 250);
  const t = data ? Array.from(data.t, (v) => v * 1e6) : [];
  const bloch = data?.single.bloch ?? [];
  const thin = bloch.filter((_, i) => i % Math.max(1, Math.floor(bloch.length / 80)) === 0);
  const final = bloch[bloch.length - 1] ?? [0, 0, -1];
  const phaseEnd = data ? data.conditionalPhase[data.conditionalPhase.length - 1]! : 0;
  const wrapped = ((((phaseEnd % TWO_PI) + TWO_PI) % TWO_PI) / Math.PI).toFixed(3);
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Segmented label="Pulse" value={r.protocol} options={[{ id: "optimal", label: "Time-optimal", title: "One pulse with a smooth phase, found by numerical optimization" }, { id: "jaksch", label: "Three pulses", title: "π on the control, 2π on the target, π on the control" }]} onChange={(protocol) => sim.set({ rydberg: { protocol } })} />
        <Slider id="go" label="Rabi frequency Ω" value={r.omegaHz} min={0.5e6} max={20e6} log format={fmt.hz} onChange={(v) => sim.set({ rydberg: { omegaHz: v } })} />
        <Slider id="gs" label="Spacing of the two atoms" value={r.pairSpacingM} min={2e-6} max={10e-6} step={0.1e-6} format={(v) => `${(v * 1e6).toFixed(1)} µm`} onChange={(v) => sim.set({ rydberg: { pairSpacingM: v } })} hint="Sets V = C6 / r⁶, so V over Ω." />
        <Slider id="gn" label="Rydberg level n" value={r.n} min={30} max={100} step={1} format={(v) => String(Math.round(v))} onChange={(v) => sim.set({ rydberg: { n: Math.round(v) } })} />
        <Readouts
          items={[
            { label: "Gate time", value: data ? fmt.us(data.duration) : "...", note: data ? `Ω T = ${(data.duration * d.rydberg.omega).toFixed(2)}` : undefined },
            { label: "V / Ω", value: ratio.toFixed(0), note: `V = ${fmt.hz(d.rydberg.pairInteraction / TWO_PI)} at this spacing.` },
            { label: "Conditional phase", value: data ? `${wrapped} π` : "...", note: "Phase on |11⟩ minus twice the phase on |01⟩. A CZ needs π." },
            { label: "Fidelity", value: data ? fmt.pct(data.fidelity, 2) : "...", note: `With Rydberg decay (lifetime ${fmt.us(d.rydberg.lifetime.total)}) and the finite blockade; no laser noise, no intermediate state scattering.` },
          ]}
        />
        <Segmented label="Multi-qubit gate: controls" value={controls} options={[{ id: 1, label: "CZ" }, { id: 2, label: "CCZ" }, { id: 3, label: "CCCZ" }]} onChange={setControls} />
        <Segmented label="Interaction" value={finite ? "finite" : "ideal"} options={[{ id: "finite", label: "Real C6" }, { id: "ideal", label: "Infinite blockade" }]} onChange={(v) => setFinite(v === "finite")} />
        <Readouts
          items={[
            { label: "Multi-body phase", value: star ? `${(star.multiBodyPhase / Math.PI).toFixed(3)} π` : "...", note: starPending ? "Solving with the many-body solver..." : "Genuine phase of all atoms together, from the Möbius transform of the phase table." },
            { label: "Stays in the qubit space", value: star ? fmt.pct(star.returnProbability, 2) : "...", note: "Mean returning population over all input states." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <div className="bloch-row">
          <BlochSphere vector={final} trace={thin as [number, number, number][]} label="Bloch sphere of one atom driven to the Rydberg state: a 2π rotation returns it to the start." />
          <p className="hint">Ground state at the bottom, Rydberg state at the top. One atom makes a full circle and comes back with a minus sign.</p>
        </div>
        <LinePlot
          title="One atom (input |01⟩): ground and Rydberg populations"
          xLabel="time (µs)"
          yLabel="population"
          yDomain={[0, 1]}
          series={[
            { x: t, y: data ? Array.from(data.single.p1) : [], color: "var(--cat-atom)", width: 1.8, label: "|1⟩" },
            { x: t, y: data ? Array.from(data.single.pr) : [], color: "var(--cat-laser)", width: 1.8, label: "|r⟩" },
          ]}
          legend
        />
        <LinePlot
          title="Two atoms (input |11⟩): the blockade keeps both from being excited"
          xLabel="time (µs)"
          yLabel="population"
          yDomain={[0, 1]}
          series={[
            { x: t, y: data ? Array.from(data.pair.p11) : [], color: "var(--cat-atom)", width: 1.8, label: "|11⟩" },
            { x: t, y: data ? Array.from(data.pair.pW) : [], color: "var(--warn)", width: 1.8, label: "one excited" },
            { x: t, y: data ? Array.from(data.pair.prr) : [], color: "var(--signal)", width: 1.4, label: "|rr⟩" },
          ]}
          legend
        />
        <LinePlot
          title="Conditional phase building up during the gate"
          xLabel="time (µs)"
          yLabel="phase / π"
          series={[{ x: t, y: data ? Array.from(data.conditionalPhase, (v) => v / Math.PI) : [], color: "var(--accent)", width: 1.8 }]}
          hGuides={[{ value: 1, label: "π", color: "var(--signal)" }]}
        />
        <LinePlot
          title="Gate infidelity against V / Ω for both pulses"
          xLabel="V / Ω"
          yLabel="1 − fidelity"
          xLog
          yLog
          series={[
            { x: ratios, y: scan ? scan.optimal.map((f) => Math.max(1 - f, 1e-7)) : [], color: "var(--cat-atom)", width: 1.8, label: "time-optimal" },
            { x: ratios, y: scan ? scan.jaksch.map((f) => Math.max(1 - f, 1e-7)) : [], color: "var(--cat-laser)", width: 1.8, label: "three pulses" },
          ]}
          vGuides={[{ value: ratio, color: "var(--signal)" }]}
          legend
        />
        {star ? (
          <figure className="plot budget" aria-label="Phases of the multi-qubit gate">
            <figcaption className="eyebrow">Phase on each input of the {controls === 1 ? "CZ" : controls === 2 ? "CCZ" : "CCCZ"} gate (star geometry, target in the middle)</figcaption>
            <ul>
              {Array.from(star.phases).map((p, k) => (
                <li key={k}>
                  <span className="b-label">{k.toString(2).padStart(controls + 1, "0")}</span>
                  <span className="b-track"><i style={{ width: `${Math.max(2, ((((p % TWO_PI) + TWO_PI) % TWO_PI) / TWO_PI) * 100)}%` }} /></span>
                  <b className="num">{(((((p % TWO_PI) + TWO_PI) % TWO_PI)) / Math.PI).toFixed(2)} π</b>
                </li>
              ))}
            </ul>
          </figure>
        ) : null}
      </div>
      <PanelNote>
        Simplified model: the pulse is applied to ideal three-level atoms (|0⟩ decoupled, |1⟩ coupled to |r⟩) in the
        infinite-blockade limit for the optimal pulse family, with the finite V used when integrating the four-level pair.
        The time-optimal pulse is found by Nelder-Mead optimization in code, seeded near published parameters; the result
        is checked by the fidelity, not copied. Decay is a non-Hermitian term; laser noise and intermediate-state scattering
        are in the error budget, not here.
      </PanelNote>
    </div>
  );
}
