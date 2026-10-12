import { useMemo, useState } from "react";
import { LinePlot } from "@lab-na/components/ui/charts/LinePlot";
import { Slider, Segmented, Readouts, PanelNote } from "@lab-na/components/ui/Controls";
import { sim, useSim } from "../../../systems/SimulationStore";
import { useExploration } from "../../../systems/ExplorationStore";
import { usePhysics } from "@lab-na/hooks/usePhysics";
import { getController } from "../../../systems/controllerRef";
import { SCALING } from "@lab-na/config/defaults";
import { REFERENCE } from "@lab-na/physics/scaling";

/**
 * How big can the array get? Three limits compete: laser power (every tweezer
 * needs its own depth), the field of view of the objective, and the device
 * that makes the spots (an SLM has a pixel budget, a pair of AODs a
 * time-bandwidth budget). Rearrangement time grows too, because more atoms
 * mean more moves.
 */
export function ScalingPanel() {
  const s = useSim((x) => x);
  const mode = useExploration((x) => x.arrayMode);
  const [power, setPower] = useState(() => (Math.log10(SCALING.laserPowerW) / Math.log10(200)) * 100);
  const efficiency = 0.4;
  const sites = useMemo(() => Array.from({ length: 30 }, (_, i) => Math.round(10 ** (1 + (i / 29) * 4))), []);
  const args = {
    atom: s.atom,
    wavelengthNm: s.tweezer.wavelengthNm,
    waistM: s.tweezer.waistM,
    depthK: s.tweezer.depthK,
    laserPower: powerW(power),
    efficiency,
    fieldDiameter: SCALING.fieldOfViewM,
    spacing: s.array.spacingM,
    slmPixels: SCALING.slmPixels,
    aodSpotsPerAxis: SCALING.aodSpotsPerAxis,
    mode,
    sites,
  };
  const { data } = usePhysics("scalingLimits", args, [JSON.stringify(args)], 40);
  const sides = [4, 6, 8, 10, 14, 20];
  const rargs = { sides, algorithm: s.rearrange.algorithm, meanAtoms: s.loading.meanAtoms, mode: s.loading.mode, trials: 24, seed: 11, spacing: s.array.spacingM };
  const { data: rs, pending } = usePhysics("rearrangeScaling", rargs, [JSON.stringify(rargs)], 200);
  const limit = data ? (mode === "slm" ? data.slm : data.aod) : 0;
  const limiting = data?.limiting;
  const names = { power: "laser power", field: "field of view", slm: "SLM pixels", aod: "AOD bandwidth" } as const;
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Segmented label="Array made by" value={mode} options={[{ id: "slm", label: "SLM hologram" }, { id: "aod", label: "Crossed AODs" }]} onChange={(m) => getController()?.setArrayMode(m)} />
        <Slider id="lp" label="Laser power at the atoms" value={power} min={0} max={100} step={1} format={(v) => `${powerW(v).toFixed(0)} W`} onChange={(v) => setPower(v)} hint="Before the 40 percent efficiency of the SLM or AOD and optics." />
        <Slider id="dep" label="Tweezer depth" value={s.tweezer.depthK} min={0.2e-3} max={5e-3} log format={(v) => `${(v * 1e3).toFixed(2)} mK`} onChange={(v) => sim.set({ tweezer: { depthK: v } })} />
        <Slider id="spc" label="Site spacing" value={s.array.spacingM} min={2e-6} max={10e-6} step={0.1e-6} format={(v) => `${(v * 1e6).toFixed(1)} µm`} onChange={(v) => sim.set({ array: { spacingM: v } })} />
        <Readouts
          items={[
            { label: "Limit by laser power", value: data ? data.byPower.toFixed(0) : "...", note: "Sites whose tweezers can all be deep enough." },
            { label: "Limit by field of view", value: data ? data.byField.toFixed(0) : "...", note: `Square lattice in a ${(SCALING.fieldOfViewM * 1e3).toFixed(1)} mm field.` },
            { label: mode === "slm" ? "Limit by SLM pixels" : "Limit by AOD bandwidth", value: data ? (mode === "slm" ? data.bySlm : data.byAod).toFixed(0) : "...", note: mode === "slm" ? `${SCALING.slmPixels} by ${SCALING.slmPixels} pixels, about 8 pixels per spot axis.` : `${SCALING.aodSpotsPerAxis} resolvable spots per axis.` },
            { label: "Largest array", value: data ? limit.toFixed(0) : "...", note: limiting ? `Set by ${names[limiting]}.` : undefined },
            { label: "Demonstrated", value: `${REFERENCE.arraySizeLarge} tweezers`, note: "A reference point from published experiments, for scale." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Laser power needed against number of tweezers"
          xLabel="tweezers"
          yLabel="power (W)"
          xLog
          yLog
          series={[{ x: sites, y: data ? Array.from(data.power) : [], color: "var(--cat-laser)", width: 1.8 }]}
          hGuides={[{ value: powerW(power) * efficiency, label: "available", color: "var(--signal)" }]}
          vGuides={data ? [{ value: Math.max(1, data.byField), label: "field of view", color: "var(--text-faint)" }] : []}
        />
        <LinePlot
          title="Time to rearrange to a defect-free square, against its side"
          xLabel="target side (atoms)"
          yLabel="time (ms)"
          series={[{ x: sides, y: rs ? rs.map((r) => r.timeS * 1e3) : [], color: "var(--cat-atom)", width: 1.8 }]}
          marks={rs ? rs.map((r, i) => ({ x: sides[i]!, y: r.timeS * 1e3 })) : []}
        />
        <LinePlot
          title="Probability that the result is defect-free"
          xLabel="target side (atoms)"
          yLabel="probability"
          yDomain={[0, 1]}
          series={[{ x: sides, y: rs ? rs.map((r) => r.pDefectFree) : [], color: "var(--warn)", width: 1.8 }]}
        />
        <p className="hint">
          {pending ? "Computing rearrangement statistics..." : "Loss during the check image and the moves makes a perfect array less likely as the array grows, which is why large machines repeat the cycle or accept a few defects."}
        </p>
      </div>
      <PanelNote>
        Simplified model: each limit is computed separately and the smallest wins. Power per tweezer comes from the trap depth
        and waist; the SLM limit assumes 8 pixels per spot axis; the AOD limit is the time-bandwidth product per axis.
        Rearrangement statistics are Monte Carlo over a few trials, so they are noisy.
      </PanelNote>
    </div>
  );
}

/** The power slider is a 0 to 100 index on a log scale from 1 W to 200 W. */
function powerW(index: number): number {
  return 10 ** ((index / 100) * Math.log10(200));
}
