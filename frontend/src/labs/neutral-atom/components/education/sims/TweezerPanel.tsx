import { useMemo } from "react";
import { LinePlot } from "@lab-na/components/ui/charts/LinePlot";
import { Slider, Segmented, Readouts, PanelNote, fmt } from "@lab-na/components/ui/Controls";
import { sim, useDerived, useSim } from "../../../systems/SimulationStore";
import { useExploration } from "../../../systems/ExplorationStore";
import { getController } from "../../../systems/controllerRef";
import { usePhysics } from "@lab-na/hooks/usePhysics";
import { TWEEZER } from "@lab-na/config/defaults";
import { SPECIES } from "@lab-na/data/atoms";
import { rayleighRange, waistFromNA } from "@lab-na/physics/gaussian";
import { Heatmap } from "./Heatmap";

/**
 * One optical tweezer: a tightly focused red-detuned beam. The depth, the
 * radial and axial trap frequencies, the scattering and the dephasing all
 * follow from the wavelength, the waist and the power, computed from the
 * polarizability of the species (both fine-structure lines, including the
 * counter-rotating terms). The array of tweezers is made either by an SLM
 * hologram, computed here with Gerchberg-Saxton, or by crossed AODs.
 */
export function TweezerPanel() {
  const s = useSim((x) => x);
  const d = useDerived();
  const mode = useExploration((x) => x.arrayMode);
  const t = s.tweezer;
  const tw = d.tweezer;
  const sp = SPECIES[s.atom];
  const potArgs = { atom: s.atom, wavelengthNm: t.wavelengthNm, waistM: t.waistM, depthK: t.depthK, rMax: 2.5 * t.waistM, zMax: 3 * rayleighRange(t.waistM, t.wavelengthNm * 1e-9), nr: 4, nz: 4 };
  const { data: pot } = usePhysics("tweezerPotential", potArgs, [JSON.stringify(potArgs)], 30);
  const scanNm = useMemo(() => Array.from({ length: 41 }, (_, i) => 790 + (i / 40) * 290), []);
  const scanArgs = { atom: s.atom, waistM: t.waistM, depthK: t.depthK, temperatureK: t.temperatureK, wavelengthsNm: scanNm };
  const { data: scan } = usePhysics("tweezerScan", scanArgs, [JSON.stringify(scanArgs)], 60);
  const motArgs = { atom: s.atom, wavelengthNm: t.wavelengthNm, waistM: t.waistM, depthK: t.depthK, temperatureK: t.temperatureK, periods: 8, seed: 3 };
  const { data: motion } = usePhysics("tweezerMotion", motArgs, [JSON.stringify(motArgs)], 80);
  const size = 64;
  const rows = Math.min(s.array.rows, 12);
  const cols = Math.min(s.array.cols, 12);
  const pitch = Math.max(3, Math.floor((size * 0.8) / (Math.max(rows, cols) + 1)));
  const holoArgs = { size, rows, cols, pitch, iterations: 30, weighted: true, seed: 5 };
  const { data: holo } = usePhysics("hologram", holoArgs, [JSON.stringify(holoArgs)], 150);
  const waistLimit = waistFromNA(t.wavelengthNm * 1e-9, t.na);
  const harmonicOk = tw.anharmonicity < 0.15;

  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Slider id="twl" label="Wavelength" value={t.wavelengthNm} min={TWEEZER.wavelengthRangeNm[0]} max={TWEEZER.wavelengthRangeNm[1]} step={1} format={(v) => `${v.toFixed(0)} nm`} onChange={(v) => sim.set({ tweezer: { wavelengthNm: v } })} hint={sp.tweezer.note} />
        <Slider id="tww" label="Waist" value={t.waistM} min={TWEEZER.waistRangeM[0]} max={TWEEZER.waistRangeM[1]} step={0.02e-6} format={(v) => `${(v * 1e6).toFixed(2)} µm`} onChange={(v) => sim.set({ tweezer: { waistM: v } })} />
        <Slider id="twna" label="Objective NA" value={t.na} min={TWEEZER.naRange[0]} max={TWEEZER.naRange[1]} step={0.01} format={(v) => v.toFixed(2)} onChange={(v) => sim.set({ tweezer: { na: v } })} hint={`Smallest waist for this NA and wavelength: ${(waistLimit * 1e6).toFixed(2)} µm.`} />
        <Slider id="twd" label="Trap depth" value={t.depthK} min={TWEEZER.depthRangeK[0]} max={TWEEZER.depthRangeK[1]} log format={(v) => `${(v * 1e3).toFixed(2)} mK`} onChange={(v) => sim.set({ tweezer: { depthK: v } })} hint="Depth as U over kB. The power follows." />
        <Slider id="twt" label="Atom temperature" value={t.temperatureK} min={TWEEZER.temperatureRangeK[0]} max={TWEEZER.temperatureRangeK[1]} log format={(v) => `${(v * 1e6).toFixed(1)} µK`} onChange={(v) => sim.set({ tweezer: { temperatureK: v } })} />
        <Segmented label="Array made by" value={mode} options={[{ id: "slm", label: "SLM hologram", title: "Static, any pattern, slow to change" }, { id: "aod", label: "Crossed AODs", title: "Fast, rows and columns only" }]} onChange={(m) => getController()?.setArrayMode(m)} />
        <Readouts
          items={[
            { label: "Power for one tweezer", value: Number.isFinite(tw.powerW) ? `${(tw.powerW * 1e3).toFixed(2)} mW` : "no trap", note: tw.repulsive ? "Blue of the resonance: the atom is pushed out, not held." : "At the focus, before optics losses." },
            { label: "Radial and axial frequency", value: `${(tw.frequencyRHz / 1e3).toFixed(0)} kHz and ${(tw.frequencyZHz / 1e3).toFixed(1)} kHz`, note: `Rayleigh range ${(tw.zR * 1e6).toFixed(2)} µm.` },
            { label: "Depth in frequency units", value: `${tw.depthMhz.toFixed(1)} MHz` },
            { label: "Anharmonicity", value: fmt.pct(tw.anharmonicity, 1), note: harmonicOk ? "The harmonic approximation is good for this atom." : "The atom explores the Gaussian shape; the harmonic frequencies are rough." },
            { label: "Scattering rate", value: `${tw.scatterRate.toFixed(1)} per s`, note: `Heating ${(tw.heatingKPerS * 1e6).toFixed(2)} µK/s from recoil.` },
            { label: "Differential light shift", value: `${tw.diffShiftHz.toFixed(0)} Hz`, note: `η = ${tw.eta.toExponential(1)} between the two qubit states, at the trap depth.` },
            { label: "T2* from thermal motion", value: fmt.us(tw.t2StarS) },
            { label: "Lamb-Dicke parameter (radial)", value: tw.lambDickeR.toFixed(2), note: "Photon recoil over the trap's zero-point size, for the cooling-line light." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Potential across the focus, with the harmonic approximation"
          xLabel="radial position (µm)"
          yLabel="U / kB (mK)"
          series={[
            { x: pot ? Array.from(pot.radius, (v) => v * 1e6) : [], y: pot ? Array.from(pot.radial, (v) => v * 1e3) : [], color: "var(--cat-atom)", width: 1.8, label: "Gaussian" },
            { x: pot ? Array.from(pot.radius, (v) => v * 1e6) : [], y: pot ? Array.from(pot.radialHarmonic, (v) => v * 1e3) : [], color: "var(--text-faint)", dash: "5 3", label: "harmonic" },
          ]}
          yDomain={[-t.depthK * 1e3 * 1.1, t.depthK * 1e3 * 0.2]}
          hGuides={[{ value: (t.temperatureK * 1e3), label: "atom energy", color: "var(--signal)" }]}
          legend
        />
        <LinePlot
          title="Potential along the beam: the trap is much longer than it is wide"
          xLabel="axial position (µm)"
          yLabel="U / kB (mK)"
          series={[
            { x: pot ? Array.from(pot.axis, (v) => v * 1e6) : [], y: pot ? Array.from(pot.axial, (v) => v * 1e3) : [], color: "var(--cat-laser)", width: 1.8, label: "Lorentzian" },
            { x: pot ? Array.from(pot.axis, (v) => v * 1e6) : [], y: pot ? Array.from(pot.axialHarmonic, (v) => v * 1e3) : [], color: "var(--text-faint)", dash: "5 3", label: "harmonic" },
          ]}
          yDomain={[-t.depthK * 1e3 * 1.1, t.depthK * 1e3 * 0.2]}
          legend
        />
        <LinePlot
          title="Power needed for this depth against wavelength"
          xLabel="wavelength (nm)"
          yLabel="power (mW)"
          yLog
          series={[{ x: scanNm, y: scan ? scan.powerMw : [], color: "var(--warn)", width: 1.8 }]}
          vGuides={[{ value: t.wavelengthNm, color: "var(--signal)" }]}
        />
        <LinePlot
          title="Scattering rate at that power: the cost of getting closer to the lines"
          xLabel="wavelength (nm)"
          yLabel="photons per second"
          yLog
          series={[{ x: scanNm, y: scan ? scan.scatter : [], color: "var(--cat-control)", width: 1.8 }]}
          vGuides={[{ value: t.wavelengthNm, color: "var(--signal)" }]}
        />
        <LinePlot
          title="One thermal atom oscillating in the trap: radial position against time"
          xLabel="time (µs)"
          yLabel="x (µm)"
          series={[{ x: motion ? Array.from(motion.t, (v) => v * 1e6) : [], y: motion ? Array.from(motion.x, (v) => v * 1e6) : [], color: "var(--accent)", width: 1.4 }]}
        />
        <div className="holo-row">
          {holo ? <Heatmap values={holo.phase} width={size} height={size} label="SLM phase pattern" phase min={-Math.PI} max={Math.PI} /> : null}
          {holo ? <Heatmap values={holo.intensity} width={size} height={size} label="Focal plane intensity of the hologram" /> : null}
          <p className="hint">
            {mode === "slm" ? "SLM: a phase hologram from 30 Gerchberg-Saxton iterations. Its Fourier transform is the array. " : "AOD: two orthogonal tone combs make a row and column grid; this is the SLM equivalent shown for comparison. "}
            {holo ? `Light in the spots: ${fmt.pct(holo.efficiency, 0)}. Spot uniformity: ${fmt.pct(holo.uniformity, 1)}.` : "Computing..."}
          </p>
        </div>
      </div>
      <PanelNote>
        Simplified model: the polarizability uses the two fine-structure lines of the species, including counter-rotating terms,
        and no other levels. The potential is the full Gaussian beam, not only the harmonic part. Hologram uses a scalar
        Fourier optics model with an ideal lens.
      </PanelNote>
    </div>
  );
}
