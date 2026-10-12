import { useMemo } from "react";
import { LinePlot } from "@lab-ti/components/ui/charts/LinePlot";
import { Slider, Segmented, Readouts, PanelNote, fmt } from "@lab-ti/components/ui/Controls";
import { sim, useSim } from "@lab-ti/systems/SimulationStore";
import { SPECIES } from "@lab-ti/data/species";
import { DETECTION } from "@lab-ti/config/defaults";
import { countDistributions, detectionError, optimalThreshold, type DetectionConfig } from "@lab-ti/physics/detection";

/**
 * State-dependent fluorescence. A bright ion gives a Poisson count with a high
 * mean, a dark one only background; the overlap of the two sets the error. The
 * PMT counts photons; an EMCCD adds excess noise from the electron
 * multiplication. Off-resonant pumping during the window moves ions between
 * the states and fattens the tails.
 */
export function ReadoutPanel() {
  const s = useSim((x) => x);
  const det = s.detection;
  const sp = SPECIES[s.species];
  const cfg: DetectionConfig = useMemo(
    () => ({ detector: det.detector, brightRate: det.brightRate, darkRate: det.darkRate, time: det.timeS, darkToBright: det.darkToBright, brightToDark: det.brightToDark, readNoise: DETECTION.emccdReadNoise }),
    [det],
  );
  const thr = useMemo(() => optimalThreshold(cfg), [cfg]);
  const err = useMemo(() => detectionError(cfg, thr), [cfg, thr]);
  const nmax = Math.ceil(det.brightRate * det.timeS + 5 * Math.sqrt(2 * det.brightRate * det.timeS + 1) + 8);
  const dist = useMemo(() => countDistributions(cfg, nmax), [cfg, nmax]);
  const ns = Array.from({ length: nmax + 1 }, (_, i) => i);
  const windows = useMemo(() => Array.from({ length: 26 }, (_, i) => 20e-6 * (1000e-6 / 20e-6) ** (i / 25)), []);
  const byTime = useMemo(
    () => windows.map((t) => {
      const c = { ...cfg, time: t };
      return detectionError(c, optimalThreshold(c)).average;
    }),
    [cfg, windows],
  );
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Segmented label="Detector" value={det.detector} options={[{ id: "pmt", label: "PMT", title: "Photon counting" }, { id: "emccd", label: "EMCCD", title: "Camera with electron multiplication" }]} onChange={(detector) => sim.set({ detection: { detector } })} />
        <Slider id="win" label="Detection window" value={det.timeS} min={DETECTION.timeRangeS[0]} max={DETECTION.timeRangeS[1]} log format={fmt.us} onChange={(v) => sim.set({ detection: { timeS: v } })} />
        <Slider id="br" label="Bright count rate" value={det.brightRate} min={5e3} max={5e5} log format={(v) => `${fmt.sci(v, 1)} /s`} onChange={(v) => sim.set({ detection: { brightRate: v } })} hint="Photons detected per second from a bright ion." />
        <Slider id="dr" label="Background rate" value={det.darkRate} min={10} max={1e4} log format={(v) => `${v.toFixed(0)} /s`} onChange={(v) => sim.set({ detection: { darkRate: v } })} />
        <Slider id="d2b" label="Dark to bright pumping" value={det.darkToBright} min={0.1} max={2000} log format={(v) => `${v.toFixed(1)} /s`} onChange={(v) => sim.set({ detection: { darkToBright: v } })} hint="Off-resonant excitation of the dark state during detection." />
        <Slider id="b2d" label="Bright to dark leakage" value={det.brightToDark} min={0.1} max={2000} log format={(v) => `${v.toFixed(1)} /s`} onChange={(v) => sim.set({ detection: { brightToDark: v } })} />
        <Readouts
          items={[
            { label: "Mean counts, bright and dark", value: `${(det.brightRate * det.timeS).toFixed(1)} and ${(det.darkRate * det.timeS).toFixed(2)}` },
            { label: "Best threshold", value: `${thr} counts`, note: "Call the ion bright above this number." },
            { label: "Dark misread as bright", value: fmt.sci(err.darkMisread, 2) },
            { label: "Bright misread as dark", value: fmt.sci(err.brightMisread, 2) },
            { label: "Detection fidelity", value: fmt.pct(1 - err.average, 3), note: `For ${sp.symbol}, bright is the ${sp.qubit.bright === "one" ? sp.qubit.one : sp.qubit.zero} state.` },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Photon count distributions for a dark and a bright ion"
          xLabel="photons detected in the window"
          yLabel="probability"
          series={[
            { x: ns, y: Array.from(dist.dark), color: "var(--cat-laser)", label: "dark", area: true },
            { x: ns, y: Array.from(dist.bright), color: "var(--cat-ion)", label: "bright", area: true },
          ]}
          vGuides={[{ value: thr + 0.5, label: "threshold", color: "var(--signal)" }]}
          legend
        />
        <LinePlot
          title="Same distributions on a log scale, showing the tails that cause errors"
          xLabel="photons detected"
          yLabel="probability"
          yLog
          yDomain={[1e-9, 1]}
          series={[
            { x: ns, y: Array.from(dist.dark), color: "var(--cat-laser)" },
            { x: ns, y: Array.from(dist.bright), color: "var(--cat-ion)" },
          ]}
          vGuides={[{ value: thr + 0.5, color: "var(--signal)" }]}
        />
        <LinePlot
          title="Detection error against window length: longer helps until pumping takes over"
          xLabel="window (s)"
          yLabel="average error"
          xLog
          yLog
          series={[{ x: windows, y: byTime, color: "var(--accent)", width: 1.8 }]}
          marks={[{ x: det.timeS, y: Math.max(err.average, 1e-9) }]}
        />
      </div>
      <PanelNote>
        Simplified model: Poisson counts for a PMT; for an EMCCD a Gaussian with variance F²·mean plus read noise, F² = 2. Pumping
        during the window is a single exponential transition time per shot.
      </PanelNote>
    </div>
  );
}
