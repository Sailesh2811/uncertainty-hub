import { useMemo } from "react";
import { LinePlot } from "@lab-na/components/ui/charts/LinePlot";
import { Slider, Segmented, Readouts, PanelNote, fmt } from "@lab-na/components/ui/Controls";
import { sim, useDerived, useSim } from "../../../systems/SimulationStore";
import { useExploration } from "../../../systems/ExplorationStore";
import { getController } from "../../../systems/controllerRef";
import { usePhysics } from "@lab-na/hooks/usePhysics";
import { COOLING_STAGES, MOT, SUBDOPPLER } from "@lab-na/config/defaults";
import { SPECIES } from "@lab-na/data/atoms";

/**
 * The magneto-optical trap and the cooling that follows it. Six beams with
 * circular polarization and a quadrupole field make a restoring force that
 * works through the Zeeman shift; the force curves, capture velocity, loading
 * curve and cloud size are computed from the scattering rate of the cooling
 * line. After loading, a compressed MOT and sub-Doppler cooling (polarization
 * gradient or gray molasses) bring the cloud from the Doppler limit to about
 * ten microkelvin, cold enough for a tweezer to hold.
 */
export function MotPanel() {
  const s = useSim((x) => x);
  const d = useDerived();
  const loadPath = useExploration((x) => x.loadPath);
  const sp = SPECIES[s.atom];
  const c = s.cooling;
  const motArgs = { atom: s.atom, ...s.mot, temperatureK: MOT.temperatureK };
  const { data } = usePhysics("mot", motArgs, [JSON.stringify(motArgs)], 40);
  const coolArgs = {
    mot: motArgs,
    cmot: { detuningOverGamma: c.cmotDetuning, saturationPerBeam: c.cmotSaturation, gradientGaussPerCm: c.cmotGradient, durationS: c.cmotMs * 1e-3 },
    pgc: { detuningOverGamma: c.pgcDetuning, saturationPerBeam: c.pgcSaturation, durationS: c.pgcMs * 1e-3 },
    gray: { detuningOverGamma: c.grayDetuning, saturationPerBeam: c.graySaturation, durationS: c.grayMs * 1e-3 },
    startTemperatureK: COOLING_STAGES.startTemperatureK,
  };
  const { data: tl } = usePhysics("coolingTimeline", coolArgs, [JSON.stringify(coolArgs)], 60);
  const detunings = useMemo(() => Array.from({ length: 40 }, (_, i) => -14 + (i / 39) * 13), []);
  const mapArgs = { atom: s.atom, stage: "pgc" as const, detunings, saturations: [0.5, 1, 2] };
  const { data: map } = usePhysics("subDopplerMap", mapArgs, [s.atom], 60);
  const st = d.mot;
  const stageT = d.stageTemperatures;
  const shown = c.shown;
  const sci = (v: number) => fmt.sci(v, 2);
  const pathNote = { dispenser: "Dispenser alone: the vapor is the source.", "2dmot": "2D MOT plus push beam: a cold, fast atomic beam fills the 3D MOT. About 30 times the dispenser rate in this model.", zeeman: "Zeeman slower: a field gradient keeps a counter-propagating beam on resonance as the beam slows. About 12 times the dispenser rate in this model." }[loadPath];

  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Segmented label="Loading path" value={loadPath} options={[{ id: "dispenser", label: "Dispenser" }, { id: "2dmot", label: "2D MOT" }, { id: "zeeman", label: "Zeeman slower" }]} onChange={(p) => getController()?.setLoadPath(p) ?? sim.set({ loadPath: p })} />
        <p className="hint">{pathNote}</p>
        <Slider id="mdet" label="Detuning" value={s.mot.detuningOverGamma} min={MOT.detuningRange[0]} max={MOT.detuningRange[1]} step={0.1} format={(v) => `${v.toFixed(1)} Γ`} onChange={(v) => sim.set({ mot: { detuningOverGamma: v } })} hint={`Γ = 2π × ${sp.cooling.gammaMhz} MHz. Red of the cycling line.`} />
        <Slider id="msat" label="Intensity per beam" value={s.mot.saturationPerBeam} min={MOT.saturationRange[0]} max={MOT.saturationRange[1]} log format={(v) => `${v.toFixed(2)} Isat`} onChange={(v) => sim.set({ mot: { saturationPerBeam: v } })} />
        <Slider id="mgrad" label="Field gradient" value={s.mot.gradientGaussPerCm} min={MOT.gradientRange[0]} max={MOT.gradientRange[1]} step={0.5} format={(v) => `${v.toFixed(1)} G/cm`} onChange={(v) => sim.set({ mot: { gradientGaussPerCm: v } })} />
        <Slider id="mrad" label="Beam radius" value={s.mot.beamRadiusM} min={3e-3} max={20e-3} step={0.5e-3} format={(v) => `${(v * 1e3).toFixed(1)} mm`} onChange={(v) => sim.set({ mot: { beamRadiusM: v } })} hint="A bigger beam captures faster atoms; the capture velocity scales with its radius." />
        <Slider id="mvap" label="Vapor pressure" value={s.mot.vaporPressureMbar} min={MOT.vaporRange[0]} max={MOT.vaporRange[1]} log format={(v) => `${fmt.sci(v, 0)} mbar`} onChange={(v) => sim.set({ mot: { vaporPressureMbar: v } })} hint="Set by the dispenser current." />
        <Segmented label="Cloud shown in the scene" value={shown} options={[{ id: "mot", label: "MOT" }, { id: "cmot", label: "Compressed" }, { id: "pgc", label: "Gradient cooling" }, { id: "gray", label: "Gray molasses" }]} onChange={(v) => sim.set({ cooling: { shown: v } })} />
        <Slider id="pgcd" label="Gradient cooling detuning" value={c.pgcDetuning} min={-14} max={-1} step={0.5} format={(v) => `${v.toFixed(1)} Γ`} onChange={(v) => sim.set({ cooling: { pgcDetuning: v } })} />
        <Slider id="pgcs" label="Gradient cooling intensity" value={c.pgcSaturation} min={0.1} max={4} log format={(v) => `${v.toFixed(2)} Isat`} onChange={(v) => sim.set({ cooling: { pgcSaturation: v } })} hint="Lower intensity and larger detuning give colder atoms, until the floor of about ten recoil temperatures." />
        <Readouts
          items={[
            { label: "Capture velocity", value: `${st.captureVelocity.toFixed(1)} m/s`, note: "Fastest atom the beams can stop within their radius." },
            { label: "Loading rate", value: `${sci(st.loadingRate * d.loadingBoost)} atoms/s`, note: `Includes a ${d.loadingBoost}× boost from the loading path.` },
            { label: "Lifetime in the MOT", value: `${st.lifetime.toFixed(2)} s`, note: "Collisions with background gas and with other loaded atoms." },
            { label: "Atoms at steady state", value: sci(st.atoms * d.loadingBoost) },
            { label: "Cloud rms radius", value: `${(st.sigma * 1e3).toFixed(2)} mm`, note: st.densityLimited ? "Limited by radiation trapping: more atoms make a bigger cloud, not a denser one." : "Set by the temperature and the trap spring constant." },
            { label: "Doppler limit", value: `${(data ? data.dopplerLimitK * 1e6 : 0).toFixed(1)} µK`, note: "ħΓ / 2kB for this line." },
            { label: "After MOT, compressed MOT", value: `${(stageT.mot * 1e6).toFixed(0)} µK, ${(stageT.cmot * 1e6).toFixed(0)} µK` },
            { label: "After gradient cooling, gray molasses", value: `${(stageT.pgc * 1e6).toFixed(1)} µK, ${(stageT.gray * 1e6).toFixed(1)} µK`, note: `Floor ${SUBDOPPLER.floorInRecoils} recoil temperatures.` },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Force against velocity: friction near zero, then the capture limit"
          xLabel="velocity (m/s)"
          yLabel="acceleration (m/s²)"
          series={[{ x: data ? Array.from(data.velocity) : [], y: data ? Array.from(data.forceVelocity) : [], color: "var(--cat-laser)", width: 1.8 }]}
          vGuides={[{ value: st.captureVelocity, color: "var(--signal)", label: "capture" }, { value: -st.captureVelocity, color: "var(--signal)" }]}
        />
        <LinePlot
          title="Force against position: the Zeeman shift makes it restoring"
          xLabel="position (mm)"
          yLabel="acceleration (m/s²)"
          series={[{ x: data ? Array.from(data.position, (v) => v * 1e3) : [], y: data ? Array.from(data.forcePosition) : [], color: "var(--cat-atom)", width: 1.8 }]}
        />
        <LinePlot
          title="Loading: atoms in the MOT against time"
          xLabel="time (s)"
          yLabel="atoms (dispenser alone)"
          series={[{ x: data ? Array.from(data.t) : [], y: data ? Array.from(data.atoms) : [], color: "var(--accent)", width: 1.8 }]}
        />
        <LinePlot
          title="Temperature through MOT, compressed MOT and sub-Doppler cooling"
          xLabel="time (ms)"
          yLabel="temperature (µK)"
          yLog
          series={[{ x: tl ? Array.from(tl.t, (v) => v * 1e3) : [], y: tl ? Array.from(tl.temperatureK, (v) => v * 1e6) : [], color: "var(--warn)", width: 1.8 }]}
          vGuides={tl ? tl.boundaries.map((b) => ({ value: b * 1e3, color: "var(--text-faint)" })) : []}
        />
        <LinePlot
          title="Gradient cooling temperature against detuning, for three intensities"
          xLabel="detuning (Γ)"
          yLabel="temperature (µK)"
          yLog
          series={[0, 1, 2].map((j) => ({
            x: detunings,
            y: map ? detunings.map((_, i) => map.values[j * map.nx + i]! * 1e6) : [],
            color: ["var(--cat-laser)", "var(--cat-atom)", "var(--warn)"][j],
            label: `${mapArgs.saturations[j]} Isat`,
          }))}
          legend
          vGuides={[{ value: c.pgcDetuning, color: "var(--signal)" }]}
        />
      </div>
      <PanelNote>
        Simplified model: the MOT force is the six-beam sum of the two-level scattering force with a Zeeman shift linear in the
        field; capture velocity follows from stopping an atom in the beam radius. Radiation trapping is a density cap. Sub-Doppler
        temperatures follow the one-dimensional scaling T ∝ I/|δ| (coefficient 1/8 for polarization gradient, 1/16 for gray
        molasses) with a floor. Real optimum parameters are found by experiment.
      </PanelNote>
    </div>
  );
}
