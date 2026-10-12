import { useMemo } from "react";
import { LinePlot } from "@lab-ti/components/ui/charts/LinePlot";
import { Slider, Readouts, PanelNote, fmt } from "@lab-ti/components/ui/Controls";
import { sim, useDerived, useSim } from "@lab-ti/systems/SimulationStore";
import { gateModel, gateInput } from "@lab-ti/systems/gateModel";
import { physics } from "@lab-ti/physics/client";
import { usePhysics } from "@lab-ti/hooks/usePhysics";
import { GATE } from "@lab-ti/config/defaults";
import { TWO_PI } from "@lab-ti/physics/constants";
import { msBranchState, msFidelity, msEvolve } from "@lab-ti/physics/msGate";
import { SpeciesSwitch } from "./ChainPanels";

/**
 * The Molmer-Sorensen gate on two ions of the chain, with the actual coupling
 * to every normal mode. Each spin branch is a driven oscillator whose
 * phase-space path closes at tau = 2 pi / delta and whose phase accumulates the
 * entangling angle, reaching pi/4 when g_a g_b = delta^2 / 16. Detune the drive
 * or heat the motion and it stops closing, which is the whole error budget of
 * the gate in one picture.
 */
export function GatePanel() {
  const s = useSim((x) => x);
  const d = useDerived();
  const g = s.gate;
  const model = useMemo(() => gateModel(s, d), [s, d]);
  const n = d.chain.n;
  const [a, b] = g.pair;
  const target = model.modes[0]!;
  const evolution = useMemo(() => msEvolve({ modes: model.modes, tau: model.tau }), [model]);
  const fid = useMemo(() => msFidelity({ modes: model.modes, tau: model.tau, trials: 160, seed: 3 }), [model]);

  const loops = useMemo(() => {
    const lam = [target.g1 + target.g2, target.g1 - target.g2, -(target.g1 + target.g2)];
    return lam.map((l) => {
      const re: number[] = [];
      const im: number[] = [];
      for (let i = 0; i <= 120; i += 1) {
        const state = msBranchState(l, target.detuning, (i / 120) * model.tau);
        re.push(state.alpha[0]);
        im.push(state.alpha[1]);
      }
      return { re, im };
    });
  }, [target, model.tau]);

  const timeline = usePhysics("msTimeline", { modes: model.modes, tau: model.tau, samples: 100 }, [model], 40);

  const sweepKind = "detuningError" as const;
  const sweepValues = useMemo(() => Array.from({ length: 41 }, (_, i) => (-0.2 + (i / 40) * 0.4) * model.delta), [model.delta]);
  const sweep = usePhysics("msSweep", { base: { modes: model.modes.map((m) => ({ ...m, detuning: model.delta + (m.detuning - model.delta * (1 + g.detuningError)) })), tau: model.tau }, sweep: sweepKind, values: sweepValues, trials: 60 }, [model], 80);
  const nbarSweep = usePhysics("msSweep", { base: { modes: model.modes, tau: model.tau }, sweep: "nbar", values: Array.from({ length: 31 }, (_, i) => (i / 30) * 10), trials: 60 }, [model], 80);
  const heatSweep = usePhysics("msSweep", { base: { modes: model.modes, tau: model.tau }, sweep: "heatingRate", values: Array.from({ length: 31 }, (_, i) => (i / 30) * 5000), trials: 100 }, [model], 80);

  const pairOptions = Array.from({ length: n }, (_, i) => i);
  const select = (label: string, value: number, onChange: (v: number) => void, skip?: number) => (
    <label className="ctl select">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {pairOptions.filter((i) => i !== skip).map((i) => (
          <option key={i} value={i}>
            {i + 1}
          </option>
        ))}
      </select>
    </label>
  );
  const infid = 1 - fid.fidelity;

  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <SpeciesSwitch />
        <div className="ctl-row">
          {select("First ion", a, (v) => sim.set({ gate: { pair: [v, b] } }), b)}
          {select("Second ion", b, (v) => sim.set({ gate: { pair: [a, v] } }), a)}
          {select("Gate mode", g.modeIndex, (v) => sim.set({ gate: { modeIndex: v } }))}
        </div>
        {n < 2 ? <p className="hint">A gate needs at least two ions. Add one in the chain panel.</p> : null}
        <Slider id="tau" label="Gate time" value={g.timeS} min={GATE.timeRangeS[0]} max={GATE.timeRangeS[1]} log format={fmt.us} onChange={(v) => sim.set({ gate: { timeS: v } })} hint="Sets the detuning δ = 2π / τ." />
        <Slider id="derr" label="Detuning error" value={g.detuningError} min={GATE.detuningErrorRange[0]} max={GATE.detuningErrorRange[1]} step={0.005} format={(v) => fmt.pct(v, 1)} onChange={(v) => sim.set({ gate: { detuningError: v } })} hint="A mismatch between the laser and the loop leaves the mode displaced." />
        <Slider id="gn" label="Mean phonon number of the mode" value={g.nbar} min={GATE.nbarRange[0]} max={GATE.nbarRange[1]} step={0.05} format={(v) => v.toFixed(2)} onChange={(v) => sim.set({ gate: { nbar: v } })} />
        <Slider id="heat" label="Heating rate" value={g.heatingRate} min={GATE.heatingRange[0]} max={GATE.heatingRange[1]} step={10} format={(v) => `${v.toFixed(0)} quanta/s`} onChange={(v) => sim.set({ gate: { heatingRate: v } })} />
        <div className="btn-row">
          <button type="button" onClick={() => sim.set({ gate: { detuningError: 0.05, nbar: 3 } })}>
            Detuning error and hot motion
          </button>
          <button type="button" onClick={() => sim.set({ gate: { detuningError: 0, nbar: GATE.nbar, heatingRate: 3000 } })}>
            Heating
          </button>
          <button type="button" onClick={() => sim.set({ gate: { detuningError: 0, nbar: GATE.nbar, heatingRate: GATE.heatingRate } })}>
            Ideal
          </button>
          <button
            type="button"
            title="Scan the gate time for the value that best closes the loops of the other modes"
            onClick={() =>
              void physics("tuneGate", { ...gateInput(s, d), span: 0.15, points: 61 }).then((best) => sim.set({ gate: { timeS: best.tau } }))
            }
          >
            Tune the gate time
          </button>
        </div>
        <Readouts
          items={[
            { label: "Bell state fidelity", value: fmt.pct(fid.fidelity, 3), note: `Infidelity ${fmt.sci(infid, 1)}.` },
            { label: "Lamb-Dicke parameters", value: `${model.eta[0].toFixed(3)}, ${model.eta[1].toFixed(3)}`, note: "Ion 1 and ion 2 in the gate mode." },
            { label: "Drive Rabi frequency", value: fmt.hz(model.omegaRabi / TWO_PI), note: "From g = ηΩ/2 and g₁g₂ = δ²/16." },
            { label: "Entangling angle at the end", value: `${((evolution.entanglingPhase / Math.PI) * 4).toFixed(3)} × π/4` },
            { label: "Residual displacement", value: evolution.residualDisplacement.toFixed(3), note: "Largest left in any mode; zero when the loop closes." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Phase-space loops of the three spin branches in the gate mode"
          xLabel="Re α"
          yLabel="Im α"
          series={loops.map((l, i) => ({ x: l.re, y: l.im, color: ["var(--cat-ion)", "var(--text-muted)", "var(--cat-laser)"][i], width: 1.8, label: ["branch +", "branch 0", "branch -"][i] }))}
          marks={loops.slice(0, 1).map((l) => ({ x: l.re[l.re.length - 1]!, y: l.im[l.im.length - 1]!, label: infid > 1e-4 ? "open" : "closed", color: infid > 1e-4 ? "var(--warn)" : "var(--readout)" }))}
          legend
        />
        <LinePlot
          title="State populations during the gate"
          xLabel="time (µs)"
          yLabel="population"
          yDomain={[0, 1]}
          series={timeline.data ? [
            { x: Array.from(timeline.data.t, (v) => v * 1e6), y: Array.from(timeline.data.dd), color: "var(--cat-laser)", label: "↓↓" },
            { x: Array.from(timeline.data.t, (v) => v * 1e6), y: Array.from(timeline.data.uu), color: "var(--cat-ion)", label: "↑↑" },
            { x: Array.from(timeline.data.t, (v) => v * 1e6), y: Array.from(timeline.data.mixed), color: "var(--warn)", label: "↑↓ + ↓↑" },
          ] : []}
          legend
        />
        <LinePlot
          title="Entangling angle against time, reaching π/4 at the gate time"
          xLabel="time (µs)"
          yLabel="angle / (π/4)"
          series={timeline.data ? [{ x: Array.from(timeline.data.t, (v) => v * 1e6), y: Array.from(timeline.data.phase, (v) => (v / Math.PI) * 4), color: "var(--readout)", width: 1.8 }] : []}
          hGuides={[{ value: 1, label: "π/4", color: "var(--signal)" }]}
        />
        <LinePlot
          title="Fidelity against detuning error"
          xLabel="detuning error (% of δ)"
          yLabel="Bell fidelity"
          yDomain={[0.5, 1.005]}
          series={sweep.data ? [{ x: sweepValues.map((v) => (v / model.delta) * 100), y: Array.from(sweep.data), color: "var(--accent)", width: 1.8 }] : []}
          marks={[{ x: g.detuningError * 100, y: fid.fidelity }]}
        />
        <LinePlot
          title="Fidelity against thermal motion and heating"
          xLabel="mean phonon number"
          yLabel="Bell fidelity"
          yDomain={[0.5, 1.005]}
          series={[
            ...(nbarSweep.data ? [{ x: Array.from({ length: 31 }, (_, i) => (i / 30) * 10), y: Array.from(nbarSweep.data), color: "var(--cat-ion)", label: "thermal n̄" }] : []),
          ]}
          legend
        />
        <LinePlot
          title="Fidelity against heating rate"
          xLabel="heating (quanta per second)"
          yLabel="Bell fidelity"
          yDomain={[0.5, 1.005]}
          series={heatSweep.data ? [{ x: Array.from({ length: 31 }, (_, i) => (i / 30) * 5000), y: Array.from(heatSweep.data), color: "var(--warn)", width: 1.8 }] : []}
          marks={[{ x: g.heatingRate, y: fid.fidelity }]}
        />
      </div>
      <PanelNote>
        Exact within the model: spin-motion dynamics for every mode of the chain, thermal initial states, spectator modes
        included. Simplified: heating is random displacement kicks averaged by Monte Carlo and shared across modes; no carrier
        or off-resonant couplings; no laser noise (see the error budget). Fidelity is with exp(iπ/4 σxσx) applied to |↓↓⟩.
      </PanelNote>
    </div>
  );
}
