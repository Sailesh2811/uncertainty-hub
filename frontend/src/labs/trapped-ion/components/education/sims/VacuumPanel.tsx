import { useMemo } from "react";
import { LinePlot } from "@lab-ti/components/ui/charts/LinePlot";
import { Slider, Toggle, Readouts, PanelNote, fmt } from "@lab-ti/components/ui/Controls";
import { sim, useDerived, useSim } from "@lab-ti/systems/SimulationStore";
import { useExploration, exploration } from "@lab-ti/systems/ExplorationStore";
import { getController } from "@lab-ti/systems/controllerRef";
import { VACUUM } from "@lab-ti/config/defaults";
import { KB } from "@lab-ti/physics/constants";
import { langevinCollisionRate } from "@lab-ti/physics/budget";

/**
 * Why the vacuum is as good as it is. A collision with a background hydrogen
 * molecule can heat an ion, knock it out of its place or out of the trap, and
 * the Langevin rate is proportional to pressure. The 3D pressure scale follows
 * the slider.
 */
export function VacuumPanel() {
  const s = useSim((x) => x);
  const d = useDerived();
  const cryo = useExploration((x) => x.cryoLayer);
  const rate = langevinCollisionRate(s.pressureMbar, VACUUM.temperatureK);
  const n = d.chain.n;
  const density = (s.pressureMbar * 100) / (KB * VACUUM.temperatureK) / 1e6;
  const meanTime = 1 / (rate * n);
  const ps = useMemo(() => Array.from({ length: 41 }, (_, i) => 10 ** (-12 + (i / 40) * 5)), []);
  const hours = (t: number) => (t >= 3600 ? `${(t / 3600).toFixed(1)} hours` : t >= 60 ? `${(t / 60).toFixed(1)} minutes` : `${t.toFixed(1)} seconds`);
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Slider id="press" label="Chamber pressure" value={s.pressureMbar} min={VACUUM.pressureRangeMbar[0]} max={VACUUM.pressureRangeMbar[1]} log format={(v) => `${fmt.sci(v, 0)} mbar`} onChange={(v) => sim.set({ pressureMbar: v })} />
        <Toggle
          label="Show the cryogenic variant layer"
          checked={cryo}
          onChange={(v) => {
            const c = getController();
            if (c) c.setCryoLayer(v);
            else exploration.set({ cryoLayer: v });
          }}
          hint="An optional variant, not the default machine: a cold shield around the trap cuts background gas and anomalous heating."
        />
        <Readouts
          items={[
            { label: "Gas density", value: `${fmt.sci(density, 1)} per cm³`, note: "Room temperature, mostly hydrogen." },
            { label: "Collision rate per ion", value: `${fmt.sci(rate, 2)} per s`, note: "Langevin capture, hydrogen on a 171Yb+ ion." },
            { label: `Mean time between collisions for ${n} ion${n === 1 ? "" : "s"}`, value: hours(meanTime) },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Mean time between collisions in a chain against pressure"
          xLabel="pressure (mbar)"
          yLabel="seconds between collisions"
          xLog
          yLog
          series={[{ x: ps, y: ps.map((p) => 1 / (langevinCollisionRate(p, VACUUM.temperatureK) * n)), color: "var(--cat-vacuum)", width: 1.8 }]}
          marks={[{ x: s.pressureMbar, y: meanTime, label: "now" }]}
          hGuides={[{ value: 3600, label: "1 hour", color: "var(--warn)" }]}
        />
        <p className="hint">
          Each collision can heat the chain, reorder it or eject an ion, and a long computation needs a stable chain. At
          1e-11 mbar a single ion suffers about one collision in 45 minutes.
        </p>
      </div>
      <PanelNote>Simplified model: Langevin capture rate for hydrogen at room temperature only.</PanelNote>
    </div>
  );
}
