import { useMemo } from "react";
import { LinePlot } from "@lab-ti/components/ui/charts/LinePlot";
import { Slider, Readouts, PanelNote, fmt } from "@lab-ti/components/ui/Controls";
import { useDerived, useSim, sim } from "@lab-ti/systems/SimulationStore";
import { usePhysics } from "@lab-ti/hooks/usePhysics";
import { SHUTTLING, SURFACE_TRAP, surfaceGeometry } from "@lab-ti/config/defaults";
import { SPECIES, COOLANT_FOR } from "@lab-ti/data/species";
import { AMU, TWO_PI } from "@lab-ti/physics/constants";
import { sympatheticRun } from "@lab-ti/physics/shuttling";
import { nbarAtTemperature } from "@lab-ti/physics/cooling";
import { SpeciesSwitch } from "./ChainPanels";

/**
 * Moving ions. The DC waveform is the minimum-norm voltage set that carries the
 * axial well along a minimum-jerk path; the heating is the energy left in the
 * ion after a classical integration in the time-dependent well. Sympathetic
 * cooling shows how a coolant ion of another species removes the heat without
 * touching the qubit ion's levels.
 */
export function ShuttlePanel() {
  const s = useSim((x) => x);
  const d = useDerived();
  const geo = useMemo(() => surfaceGeometry(12), []);
  const sp = SPECIES[s.species];
  const mass = sp.massAmu * AMU;
  const omega = TWO_PI * SHUTTLING.holdHz;
  const base = { geometry: geo, mass, from: geo.dc[0]!.x1 + 0.3e-3, to: geo.dc[11]!.x1 - 0.3e-3, omega, limit: SURFACE_TRAP.dacLimitVolts };
  const run = usePhysics("transport", { ...base, steps: 60, duration: s.transportS }, [s.species, s.transportS], 60);
  const durations = useMemo(() => Array.from({ length: 16 }, (_, i) => 2e-6 * (300e-6 / 2e-6) ** (i / 15)), []);
  const sweep = usePhysics("transportSweep", { ...base, durations }, [s.species], 80);
  const sep = usePhysics("separate", { mass, omega, duration: s.transportS * 3, steps: 3000 }, [s.species, s.transportS], 80);

  const coolantId = COOLANT_FOR[s.species] ?? "ba138";
  const coolant = SPECIES[coolantId];
  const masses = useMemo(() => [1, 1, coolant.massAmu / sp.massAmu], [coolant, sp]);
  const nb0 = nbarAtTemperature(1e-3, omega);
  const symp = useMemo(() => sympatheticRun({ masses, coolantIndex: 2, coolantRate: SHUTTLING.coolantRate, startNbar: Math.max(nb0, 5), floorNbar: 0.5, duration: 2e-4, samples: 80 }), [masses, nb0]);

  const r = run.data;
  const lines = [];
  if (r) {
    for (let k = 0; k < r.segments; k += 1) {
      lines.push({ x: Array.from(r.t, (v) => v * 1e6), y: Array.from({ length: r.t.length }, (_, i) => r.volts[i * r.segments + k]!), color: `hsl(${(k / r.segments) * 270} 60% 45%)`, width: 1.2 });
    }
  }
  const quanta = sweep.data;
  const slowdown = 2.4 / Math.max(s.transportS, 1e-9);
  void d;
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <SpeciesSwitch />
        <Slider id="tdur" label="Transport time" value={s.transportS} min={SHUTTLING.durationRangeS[0]} max={SHUTTLING.durationRangeS[1]} log format={fmt.us} onChange={(v) => sim.set({ transportS: v })} hint="Fast moves excite the motion; slow ones cost time." />
        <Readouts
          items={[
            { label: "Excess motional energy after transport", value: r ? `${r.excessQuanta.toFixed(r.excessQuanta < 10 ? 2 : 0)} quanta` : "...", note: "Classical energy above the final well, divided by ħω." },
            { label: "Largest DAC voltage", value: r ? `${r.maxVoltage.toFixed(2)} V` : "...", note: r?.saturated ? "The DAC limit is reached, so the move is not achievable." : "Within the ±10 V range." },
            { label: "Heating from separating two ions", value: sep.data ? `${sep.data.excessQuanta.toFixed(1)} quanta` : "...", note: "The well curvature passes through zero." },
            { label: "Animation slowdown", value: `×${fmt.sci(slowdown, 1)}`, note: "The 3D move is shown in slow motion." },
            { label: `Coolant ${coolant.symbol} rate`, value: `${(SHUTTLING.coolantRate / 1000).toFixed(0)} ×10³ /s`, note: "Energy leaves each mode in proportion to the coolant's share of it." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot title="DC electrode waveforms that carry the well along the lane" xLabel="time (µs)" yLabel="voltage (V)" series={lines} hGuides={[{ value: 0, color: "var(--line-strong)", dash: "1 0" }]} />
        <LinePlot
          title="Excess motional quanta against transport time"
          xLabel="transport time (s)"
          yLabel="excess quanta"
          xLog
          yLog
          series={quanta ? [{ x: durations, y: Array.from(quanta, (v) => Math.max(v, 1e-6)), color: "var(--warn)", width: 1.8 }] : []}
          marks={r ? [{ x: s.transportS, y: Math.max(r.excessQuanta, 1e-6) }] : []}
        />
        <LinePlot
          title="Sympathetic cooling: each mode of a Yb, Yb and coolant chain"
          xLabel="time (µs)"
          yLabel="mean phonon number"
          series={[0, 1, 2].map((m) => ({
            x: Array.from(symp.t, (v) => v * 1e6),
            y: Array.from({ length: symp.t.length }, (_, i) => symp.nbar[i * symp.modes + m]!),
            color: ["var(--accent)", "var(--readout)", "var(--warn)"][m],
            label: `mode ${m + 1}, ${(symp.freqs[m]!).toFixed(2)} ω`,
          }))}
          legend
        />
      </div>
      <PanelNote>
        Simplified model: minimum-norm voltages for a single well at the lane centre, a one-dimensional classical ion, and a
        model double-well for separation. Real waveforms are optimised over many more constraints, including radial
        frequencies and the RF null.
      </PanelNote>
    </div>
  );
}
