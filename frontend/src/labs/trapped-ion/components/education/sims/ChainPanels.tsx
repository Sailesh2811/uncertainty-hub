import { useMemo } from "react";
import { LinePlot } from "@lab-ti/components/ui/charts/LinePlot";
import { Slider, Segmented, Toggle, Readouts, PanelNote, fmt } from "@lab-ti/components/ui/Controls";
import { sim, useDerived, useSim } from "@lab-ti/systems/SimulationStore";
import { getController } from "@lab-ti/systems/controllerRef";
import { CHAIN, COOLING, TRAP } from "@lab-ti/config/defaults";
import { SPECIES, SPECIES_IDS, COOLANT_FOR, type SpeciesId } from "@lab-ti/data/species";
import { TWO_PI, AMU } from "@lab-ti/physics/constants";
import { axialModes, equilibrium1D } from "@lab-ti/physics/ionChain";
import { dopplerLimitK, scatteringRates } from "@lab-ti/physics/doppler";
import { sidebandCooling, eitCooling, thermalDistribution, nbarAtTemperature } from "@lab-ti/physics/cooling";
import { usePhysics } from "@lab-ti/hooks/usePhysics";
import { laser } from "@lab-ti/data/lasers";

export function SpeciesSwitch() {
  const species = useSim((s) => s.species);
  return (
    <Segmented<SpeciesId>
      label="Species"
      value={species}
      options={SPECIES_IDS.filter((id) => SPECIES[id].role === "qubit" || id === species).map((id) => ({ id, label: SPECIES[id].symbol, title: SPECIES[id].why }))}
      onChange={(id) => {
        const c = getController();
        if (c) void c.setSpecies(id);
        else sim.set({ species: id });
      }}
    />
  );
}

/** Frequencies of the lowest few axial modes against chain length, for the current axial frequency. */
function useModeTable(axialHz: number) {
  return useMemo(() => {
    const ns = Array.from({ length: 16 }, (_, i) => i + 1);
    const rows = ns.map((n) => axialModes(equilibrium1D(n), new Float64Array(n).fill(1)).freqs);
    return { ns, rows, axialHz };
  }, [axialHz]);
}

export function ModesPanel() {
  const s = useSim((x) => x);
  const d = useDerived();
  const c = d.chain;
  const table = useModeTable(s.axialHz);
  const maxN = CHAIN.maxCount - (s.coolantIon ? 1 : 0);
  const modes = s.mode.direction === "axial" ? c.axial : c.radial;
  const baseHz = s.axialHz;
  const m = Math.min(s.mode.index, c.n - 1);
  const freqHz = (v: number) => (v * baseHz) / 1e6;
  const shape = Array.from({ length: c.n }, (_, i) => modes.vectors[i * c.n + m]! / Math.sqrt(c.massesRel[i]!));
  const peak = Math.max(...shape.map(Math.abs), 1e-9);
  const coolantName = COOLANT_FOR[s.species] ? SPECIES[COOLANT_FOR[s.species]!].symbol : "Ba+";

  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <SpeciesSwitch />
        <Slider id="n" label="Ions in the chain" value={s.chainSize} min={1} max={maxN} step={1} format={(v) => `${Math.round(v)}`} onChange={(v) => sim.set({ chainSize: Math.round(v) })} />
        <Toggle label={`Add a ${coolantName} coolant ion`} checked={s.coolantIon} onChange={(v) => sim.set({ coolantIon: v })} hint="A different species shifts the mode frequencies and the mode shapes." />
        <Slider id="ax" label="Axial frequency" value={s.axialHz} min={TRAP.axialRangeHz[0]} max={TRAP.axialRangeHz[1]} step={0.05e6} format={fmt.mhz} onChange={(v) => sim.set({ axialHz: v })} />
        <Slider
          id="rad"
          label="Radial frequency"
          value={d.trap.radialHz}
          min={TRAP.radialRangeHz[0]}
          max={TRAP.radialRangeHz[1]}
          step={0.1e6}
          format={fmt.mhz}
          onChange={(v) => sim.setRadialHz(v)}
          hint="Set through the RF amplitude of the active trap. Below the critical ratio the chain buckles."
        />
        <Segmented
          label="Mode direction"
          value={s.mode.direction}
          options={[
            { id: "axial", label: "Axial" },
            { id: "radial", label: "Radial" },
          ]}
          onChange={(direction) => sim.set({ mode: { direction } })}
        />
        <Readouts
          items={[
            { label: "Length scale", value: `${(c.lengthScaleM * 1e6).toFixed(2)} µm`, note: "(e² / 4π ε0 m ω²)^(1/3)" },
            { label: "Closest spacing", value: `${(c.minSpacingM * 1e6).toFixed(2)} µm` },
            { label: "Chain shape", value: c.regime === "linear" ? "Linear" : "Zigzag", note: `Radial to axial ratio ${c.ratio.toFixed(2)} against a critical ${c.criticalRatio.toFixed(2)}.` },
            { label: "Centre-of-mass mode", value: fmt.mhz(c.axial.freqs[0]! * baseHz) },
            ...(c.n > 1 ? [{ label: "Second axial mode", value: fmt.mhz(c.axial.freqs[1]! * baseHz), note: c.n === 2 ? "The breathing mode, at sqrt(3) times the axial frequency." : undefined }] : []),
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Normal mode frequencies. Click a stem to animate that mode on the chain."
          xLabel="mode frequency (MHz)"
          yLabel={s.mode.direction === "axial" ? "Lamb-Dicke η, ion 1" : "mode"}
          series={[
            {
              x: Array.from(modes.freqs, freqHz),
              y: s.mode.direction === "axial" ? Array.from({ length: c.n }, (_, k) => c.etaAxial[k]!) : Array.from(modes.freqs, () => 1),
              stems: true,
              color: s.mode.direction === "axial" ? "var(--cat-ion)" : "var(--cat-laser)",
              width: 2.6,
            },
          ]}
          vGuides={[{ value: freqHz(modes.freqs[m]!), color: "var(--signal)", dash: "1 0", label: `mode ${m + 1}` }]}
          onPick={(x) => {
            let best = 0;
            let dist = Infinity;
            modes.freqs.forEach((f, k) => {
              const dd = Math.abs(freqHz(f) - x);
              if (dd < dist) {
                dist = dd;
                best = k;
              }
            });
            sim.set({ mode: { index: best } });
          }}
          formatY={(v) => v.toFixed(2)}
          yDomain={[0, s.mode.direction === "axial" ? Math.max(0.05, ...Array.from({ length: c.n }, (_, k) => c.etaAxial[k]!)) * 1.15 : 1.2]}
        />
        <LinePlot
          title="Displacement of each ion in the selected mode"
          xLabel="ion"
          yLabel="relative displacement"
          series={[{ x: shape.map((_, i) => i + 1), y: shape.map((v) => v / peak), stems: true, color: "var(--readout)", width: 4 }]}
          hGuides={[{ value: 0, color: "var(--line-strong)", dash: "1 0" }]}
          yDomain={[-1.2, 1.2]}
          formatX={(v) => (Number.isInteger(v) ? String(v) : "")}
        />
        <LinePlot
          title="Axial mode frequencies against the number of ions"
          xLabel="number of ions"
          yLabel="mode frequency (MHz)"
          series={[0, 1, 2, 3].map((k) => ({
            x: table.ns.filter((n) => n > k),
            y: table.rows.filter((_, i) => table.ns[i]! > k).map((r) => (r[k]! * table.axialHz) / 1e6),
            color: ["var(--accent)", "var(--readout)", "var(--warn)", "var(--cat-trap)"][k],
            label: k === 0 ? "centre of mass" : `mode ${k + 1}`,
          }))}
          marks={[{ x: Math.min(c.n, 16), y: (c.axial.freqs[0]! * baseHz) / 1e6, color: "var(--signal)" }]}
          legend
        />
      </div>
      <PanelNote>
        Harmonic trap and point charges. Normal modes are the eigenvectors of the mass-weighted Hessian of the Coulomb plus trap
        energy. A mixed-species chain uses the mass of each ion.
      </PanelNote>
    </div>
  );
}

export function CoolingPanel() {
  const s = useSim((x) => x);
  const d = useDerived();
  const sp = SPECIES[s.species];
  const cool = sp.cooling;
  const mass = sp.massAmu * AMU;
  const gamma = TWO_PI * cool.gammaMHz * 1e6;
  const delta = s.cooling.detuningOverGamma * gamma;
  const omegaZ = TWO_PI * s.axialHz;
  const rates = scatteringRates({ gamma, delta, sTotal: s.cooling.saturation, branchingToD: cool.branchingToD, repumpRate: s.cooling.repumpRate });
  const limit = dopplerLimitK({ gamma, delta, sTotal: s.cooling.saturation });
  const nbarD = Number.isFinite(limit) ? nbarAtTemperature(limit, omegaZ) : Infinity;
  const eta = d.chain.etaAxial[0] ?? 0.1;

  const curve = useMemo(() => {
    const xs = Array.from({ length: 121 }, (_, i) => -3 + (i / 120) * 4);
    const ys = xs.map((x) => scatteringRates({ gamma, delta: x * gamma, sTotal: s.cooling.saturation, branchingToD: cool.branchingToD, repumpRate: s.cooling.repumpRate }).rate / 1e6);
    return { xs, ys };
  }, [gamma, s.cooling.saturation, s.cooling.repumpRate, cool.branchingToD]);

  const run = usePhysics(
    "dopplerRun",
    delta < 0
      ? { mass, omega: omegaZ, gamma, delta, sTotal: s.cooling.saturation, wavelength: cool.wavelengthNm * 1e-9, startTemperatureK: COOLING.loadedTemperatureK, duration: 3e-4, samples: 120, seed: 4, ensemble: 12 }
      : null,
    [s.species, s.axialHz, s.cooling.saturation, s.cooling.detuningOverGamma],
    80,
  );
  const startNbar = Number.isFinite(nbarD) ? nbarD : 50;
  const etaUsed = Math.max(eta, 0.02);
  const sbRabi = s.cooling.sidebandRabiHz;
  const eitHz = s.cooling.eitDetuningHz;
  const heating = s.gate.heatingRate;
  // Cheap closed-form relaxations, computed directly on every render.
  const sideband = sidebandCooling({ omega: omegaZ, gamma: TWO_PI * COOLING.sideband.quenchLinewidthHz, eta: etaUsed, rabi: TWO_PI * sbRabi, heatingRate: heating, startNbar, duration: COOLING.sideband.durationS, samples: 100 });
  const eit = eitCooling({ gamma, omega: omegaZ, eta: etaUsed, delta: TWO_PI * eitHz, heatingRate: heating, startNbar, duration: COOLING.eit.durationS, samples: 100 });
  const final = sideband.nbar[sideband.nbar.length - 1]!;
  const fock = { n: Array.from({ length: 41 }, (_, i) => i), hot: thermalDistribution(startNbar, 40), cold: thermalDistribution(final, 40) };

  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <SpeciesSwitch />
        <Slider id="sat" label="Saturation I / I_sat" value={s.cooling.saturation} min={COOLING.saturationRange[0]} max={COOLING.saturationRange[1]} log format={(v) => v.toFixed(2)} onChange={(v) => sim.set({ cooling: { saturation: v } })} />
        <Slider id="det" label="Detuning / linewidth" value={s.cooling.detuningOverGamma} min={COOLING.detuningRange[0]} max={COOLING.detuningRange[1]} step={0.02} format={(v) => v.toFixed(2)} onChange={(v) => sim.set({ cooling: { detuningOverGamma: v } })} hint="Negative is red of resonance. Above resonance the light heats." />
        <Slider id="rep" label="Repump rate" value={s.cooling.repumpRate} min={1e4} max={1e9} log format={(v) => `${fmt.sci(v, 1)} /s`} onChange={(v) => sim.set({ cooling: { repumpRate: v } })} hint={`Without it the ion shelves in the ${sp.levels.find((l) => l.id.startsWith("D"))?.label ?? "D"} level and goes dark.`} />
        <Slider id="sb" label="Sideband Rabi frequency" value={s.cooling.sidebandRabiHz} min={2e4} max={1e6} log format={fmt.hz} onChange={(v) => sim.set({ cooling: { sidebandRabiHz: v } })} />
        <Slider id="eit" label="EIT control detuning" value={s.cooling.eitDetuningHz} min={2e7} max={3e8} log format={fmt.hz} onChange={(v) => sim.set({ cooling: { eitDetuningHz: v } })} />
        <Readouts
          items={[
            { label: "Photon scattering rate", value: fmt.sci(rates.rate, 2), unit: "per s", note: `On the ${laser(cool.laser).label} line.` },
            { label: "Shelved in the D level", value: fmt.pct(rates.rho.D), note: "Population lost to the metastable level." },
            { label: "Doppler limit", value: Number.isFinite(limit) ? `${(limit * 1e6).toFixed(0)} µK` : "heating", note: "ħΓ/2 at the best detuning; larger with saturation." },
            { label: "Mean phonon number after Doppler", value: Number.isFinite(nbarD) ? nbarD.toFixed(1) : "no cooling" },
            { label: "After sideband cooling", value: final.toFixed(3), note: `Floor ${sideband.floor.toFixed(3)}, from (Γ / 2ω)² plus heating.` },
            { label: "After EIT cooling", value: eit.nbar[eit.nbar.length - 1]!.toFixed(3), note: `Floor ${eit.floor.toFixed(3)}.` },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Photon scattering rate against laser detuning"
          xLabel="detuning / linewidth"
          yLabel="scattering (10⁶ / s)"
          series={[{ x: curve.xs, y: curve.ys, color: "var(--accent)", width: 1.8, area: true }]}
          marks={[{ x: s.cooling.detuningOverGamma, y: rates.rate / 1e6, label: "now" }]}
          vGuides={[{ value: -0.5, label: "-Γ/2", color: "var(--readout)" }]}
        />
        <LinePlot
          title="Doppler cooling of a hot ion: mean energy against time"
          xLabel="time (µs)"
          yLabel="E / kB (K)"
          yLog
          series={run.data ? [{ x: Array.from(run.data.t, (v) => v * 1e6), y: Array.from(run.data.energyK), color: "var(--cat-ion)", width: 1.8 }] : []}
          hGuides={Number.isFinite(limit) ? [{ value: limit, label: "Doppler limit", color: "var(--readout)" }] : []}
        />
        <LinePlot
          title="Sideband and EIT cooling: mean phonon number against time"
          xLabel="time (ms)"
          yLabel="n̄"
          yLog
          series={[
            { x: Array.from(sideband.t, (v) => v * 1e3), y: Array.from(sideband.nbar), color: "var(--cat-ion)", label: "resolved sideband" },
            { x: Array.from(eit.t, (v) => v * 1e3), y: Array.from(eit.nbar), color: "var(--cat-trap)", label: "EIT" },
          ]}
          legend
        />
        <LinePlot
          title="Phonon number distribution: after Doppler cooling and after sideband cooling"
          xLabel="phonon number n"
          yLabel="P(n)"
          series={[
            { x: fock.n, y: Array.from(fock.hot), color: "var(--warn)", label: "Doppler cooled", width: 1.8 },
            { x: fock.n, y: Array.from(fock.cold), color: "var(--readout)", label: "sideband cooled", width: 1.8, area: true },
          ]}
          legend
        />
      </div>
      <PanelNote>
        Simplified model: three-level rate equations with the hyperfine structure collapsed, a one-dimensional two-beam
        Doppler model, and rate equations for sideband and EIT cooling that give the textbook floors rather than a full master
        equation.
      </PanelNote>
    </div>
  );
}

