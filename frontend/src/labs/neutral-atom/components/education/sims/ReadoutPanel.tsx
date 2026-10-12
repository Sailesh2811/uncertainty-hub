import { useMemo } from "react";
import { LinePlot } from "@lab-na/components/ui/charts/LinePlot";
import { Slider, Segmented, Readouts, PanelNote, fmt } from "@lab-na/components/ui/Controls";
import { sim, useSim } from "../../../systems/SimulationStore";
import { usePhysics } from "@lab-na/hooks/usePhysics";
import { IMAGING } from "@lab-na/config/defaults";

/**
 * Imaging an atom in a tweezer. The atom scatters light from the cooling
 * transition while it is held in place by PGC-like cooling; a camera collects
 * a few percent of it. An empty site gives only background. The overlap of the
 * two photon-count distributions sets the fidelity, and the exposure trades it
 * against the chance of heating the atom out of the trap.
 */
export function ReadoutPanel() {
  const s = useSim((x) => x);
  const im = s.imaging;
  const exposures = useMemo(() => Array.from({ length: 30 }, (_, i) => 1e-3 * (80 / 1) ** (i / 29)), []);
  const args = useMemo(
    () => ({
      detector: im.detector,
      scatterRate: im.scatterRate,
      efficiency: im.efficiency,
      exposureS: im.exposureMs * 1e-3,
      background: im.background,
      readNoise: im.readNoise,
      lossPerSecond: im.lossPerSecond,
      pushOutFidelity: im.pushOutFidelity,
      priorLoss: 0.005,
      exposures,
    }),
    [im, exposures],
  );
  const { data } = usePhysics("imaging", args, [JSON.stringify(args)], 40);
  const perf = data?.perf;
  const ns = data ? Array.from(data.counts) : [];
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Segmented label="Camera" value={im.detector} options={[{ id: "scmos", label: "sCMOS", title: "No gain, about 1.5 electrons read noise" }, { id: "emccd", label: "EMCCD", title: "Electron multiplication, excess noise factor sqrt(2)" }, { id: "pmt", label: "Photon counter", title: "Pure shot noise" }]} onChange={(detector) => sim.set({ imaging: { detector, readNoise: detector === "emccd" ? IMAGING.emccdReadNoise : IMAGING.readNoiseElectrons } })} />
        <Slider id="exp" label="Exposure" value={im.exposureMs} min={IMAGING.exposureRangeS[0] * 1e3 / 2} max={IMAGING.exposureRangeS[1] * 1e3} log format={(v) => `${v.toFixed(1)} ms`} onChange={(v) => sim.set({ imaging: { exposureMs: v } })} hint="Longer collects more photons and heats the atom more." />
        <Slider id="eff" label="Collection and camera efficiency" value={im.efficiency} min={IMAGING.efficiencyRange[0]} max={IMAGING.efficiencyRange[1]} log format={(v) => fmt.pct(v, 1)} onChange={(v) => sim.set({ imaging: { efficiency: v } })} hint="Solid angle of the objective times optics and quantum efficiency." />
        <Slider id="scat" label="Scattering rate" value={im.scatterRate} min={3e4} max={2e6} log format={(v) => `${fmt.sci(v, 1)} /s`} onChange={(v) => sim.set({ imaging: { scatterRate: v } })} />
        <Slider id="bg" label="Background per site" value={im.background} min={0.1} max={50} log format={(v) => `${v.toFixed(1)} counts`} onChange={(v) => sim.set({ imaging: { background: v } })} />
        <Slider id="loss" label="Loss per second of imaging" value={im.lossPerSecond} min={0.01} max={0.9} log format={(v) => fmt.pct(v, 0)} onChange={(v) => sim.set({ imaging: { lossPerSecond: v } })} hint="Heating out of the tweezer by the imaging light." />
        <Readouts
          items={[
            { label: "Photons detected from an atom", value: perf ? perf.signal.toFixed(0) : "...", note: perf ? `Empty site: ${perf.background.toFixed(1)} on average.` : undefined },
            { label: "Best threshold", value: perf ? `${perf.threshold} counts` : "...", note: "Call a site occupied above this number." },
            { label: "Atom missed", value: perf ? fmt.sci(perf.falseNegative, 2) : "..." },
            { label: "Empty site called occupied", value: perf ? fmt.sci(perf.falsePositive, 2) : "..." },
            { label: "Detection fidelity", value: perf ? fmt.pct(perf.fidelity, 3) : "..." },
            { label: "Survival after the image", value: perf ? fmt.pct(perf.survival, 2) : "...", note: "Atoms still in the trap, so the array can be reused." },
            { label: "State readout fidelity", value: data ? fmt.pct(data.state.fidelity, 2) : "...", note: "Push out one hyperfine state, then image. Absent means the pushed-out state." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Photon counts for an empty site and for an atom"
          xLabel="photons detected in the exposure"
          yLabel="probability"
          series={[
            { x: ns, y: data ? Array.from(data.absent) : [], color: "var(--cat-laser)", label: "empty", area: true },
            { x: ns, y: data ? Array.from(data.present) : [], color: "var(--cat-atom)", label: "atom", area: true },
          ]}
          vGuides={data ? [{ value: data.threshold + 0.5, label: "threshold", color: "var(--signal)" }] : []}
          legend
        />
        <LinePlot
          title="The same distributions on a log scale, showing the tails that cause errors"
          xLabel="photons detected"
          yLabel="probability"
          yLog
          yDomain={[1e-9, 1]}
          series={[
            { x: ns, y: data ? Array.from(data.absent) : [], color: "var(--cat-laser)" },
            { x: ns, y: data ? Array.from(data.present) : [], color: "var(--cat-atom)" },
          ]}
          vGuides={data ? [{ value: data.threshold + 0.5, color: "var(--signal)" }] : []}
        />
        <LinePlot
          title="Fidelity and survival against exposure: more light helps until heating takes the atom"
          xLabel="exposure (ms)"
          yLabel="probability"
          xLog
          yDomain={[0.9, 1]}
          series={[
            { x: data ? data.sweep.exposure.map((v) => v * 1e3) : [], y: data?.sweep.fidelity ?? [], color: "var(--accent)", label: "detection fidelity", width: 1.8 },
            { x: data ? data.sweep.exposure.map((v) => v * 1e3) : [], y: data?.sweep.survival ?? [], color: "var(--warn)", label: "survival", width: 1.8 },
          ]}
          vGuides={[{ value: im.exposureMs, color: "var(--signal)" }]}
          legend
        />
        <p className="hint">
          Neutral atoms are read by presence, not by a bright and dark state. To read a qubit, one hyperfine state is pushed out
          of the trap first, so an absent atom means that state. Survival imaging, with no push-out, only checks that the atom is
          still there.
        </p>
      </div>
      <PanelNote>
        Simplified model: Poisson counts for a photon counter; for a camera a Gaussian with variance F²·mean plus read noise
        (F² = 1 for sCMOS, 2 for EMCCD). Loss during the exposure is a single exponential per shot.
      </PanelNote>
    </div>
  );
}
