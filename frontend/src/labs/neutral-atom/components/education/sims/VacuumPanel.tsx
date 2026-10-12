import { useMemo } from "react";
import { LinePlot } from "@lab-na/components/ui/charts/LinePlot";
import { Slider, Toggle, Readouts, PanelNote, fmt } from "@lab-na/components/ui/Controls";
import { sim, useSim } from "../../../systems/SimulationStore";
import { useExploration, exploration } from "../../../systems/ExplorationStore";
import { getController } from "../../../systems/controllerRef";
import { VACUUM } from "@lab-na/config/defaults";
import { KB } from "@lab-na/physics/constants";
import { backgroundLossRate, vacuumLifetime } from "@lab-na/physics/vacuum";

/**
 * Why the vacuum has to be as good as it is. A background gas atom that hits a
 * trapped atom transfers enough energy to eject it if the trap is shallow, so
 * the lifetime is inversely proportional to pressure and grows with trap
 * depth. The 3D pressure scale follows the slider.
 */
export function VacuumPanel() {
  const s = useSim((x) => x);
  const cryo = useExploration((x) => x.cryoLayer);
  const depth = s.tweezer.depthK;
  const lifetime = vacuumLifetime(s.pressureMbar, depth, cryo ? 4 : VACUUM.temperatureK);
  const rate = backgroundLossRate(s.pressureMbar, depth, cryo ? 4 : VACUUM.temperatureK);
  const density = (s.pressureMbar * 100) / (KB * (cryo ? 4 : VACUUM.temperatureK)) / 1e6;
  const ps = useMemo(() => Array.from({ length: 41 }, (_, i) => 10 ** (-12 + (i / 40) * 5)), []);
  const time = (t: number) => (t >= 3600 ? `${(t / 3600).toFixed(1)} hours` : t >= 60 ? `${(t / 60).toFixed(1)} minutes` : `${t.toFixed(1)} seconds`);
  const T = cryo ? 4 : VACUUM.temperatureK;
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Slider id="press" label="Chamber pressure" value={s.pressureMbar} min={VACUUM.pressureRangeMbar[0]} max={VACUUM.pressureRangeMbar[1]} log format={(v) => `${fmt.sci(v, 0)} mbar`} onChange={(v) => sim.set({ pressureMbar: v })} />
        <Slider id="depth" label="Tweezer depth" value={depth} min={0.2e-3} max={5e-3} log format={(v) => `${(v * 1e3).toFixed(2)} mK`} onChange={(v) => sim.set({ tweezer: { depthK: v } })} hint="A deeper trap survives harder collisions." />
        <Toggle
          label="Show the 4 K cell variant"
          checked={cryo}
          onChange={(v) => {
            const c = getController();
            if (c) c.setCryoLayer(v);
            else exploration.set({ cryoLayer: v });
            sim.set({ cryo: v });
          }}
          hint="An optional variant, not the default machine: a cold shield around the cell cuts background gas and blackbody radiation, which lengthens atom and Rydberg lifetimes."
        />
        <Readouts
          items={[
            { label: "Gas density", value: `${fmt.sci(density, 1)} per cm³`, note: `Mostly hydrogen at ${T} K.` },
            { label: "Loss rate per atom", value: `${fmt.sci(rate, 2)} per s`, note: "Collisions that transfer more energy than the trap depth." },
            { label: "Atom lifetime in the tweezer", value: time(lifetime) },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Lifetime of a trapped atom against pressure"
          xLabel="pressure (mbar)"
          yLabel="lifetime (s)"
          xLog
          yLog
          series={[{ x: ps, y: ps.map((p) => vacuumLifetime(p, depth, T)), color: "var(--cat-vacuum)", width: 1.8 }]}
          marks={[{ x: s.pressureMbar, y: lifetime, label: "now" }]}
          hGuides={[{ value: 60, label: "1 minute", color: "var(--warn)" }]}
        />
        <p className="hint">
          A circuit takes milliseconds, so lifetime hardly limits one shot. It limits how long the array can be reused and how
          many atoms of a large array survive each cycle: with thousands of atoms, one loss a minute per atom is thousands of
          losses a minute.
        </p>
      </div>
      <PanelNote>Simplified model: loss when a collision transfers more than the trap depth. The cross section scales as depth to the power -2/5 (van der Waals) and the flux as pressure over the square root of the gas temperature, anchored to a lifetime of tens of seconds at 1e-11 mbar and 1 mK. Collisional heating below the threshold is ignored.</PanelNote>
    </div>
  );
}
