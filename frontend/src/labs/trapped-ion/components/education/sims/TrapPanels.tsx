import { useMemo } from "react";
import { LinePlot } from "@lab-ti/components/ui/charts/LinePlot";
import { Slider, Segmented, Readouts, PanelNote, fmt } from "@lab-ti/components/ui/Controls";
import { usePhysics } from "@lab-ti/hooks/usePhysics";
import { sim, useDerived, useSim } from "@lab-ti/systems/SimulationStore";
import { useExploration } from "@lab-ti/systems/ExplorationStore";
import { getController } from "@lab-ti/systems/controllerRef";
import { ROD_TRAP, SURFACE_TRAP, TRAP, surfaceGeometry } from "@lab-ti/config/defaults";
import { SPECIES } from "@lab-ti/data/species";
import { AMU, E_CHARGE, TWO_PI } from "@lab-ti/physics/constants";
import { dcPotentialAt, pseudopotential } from "@lab-ti/physics/potentials";

/**
 * The Paul trap, live. The stability diagram is the Mathieu equation's
 * characteristic values; the trajectory is the ion integrated numerically in
 * the full time-dependent field. Both follow the same settings as the 3D trap.
 */

export function TrapFormSwitch() {
  const form = useExploration((s) => s.trapForm);
  return (
    <Segmented
      label="Trap form"
      value={form}
      options={[
        { id: "surface", label: "Chip trap", title: "Surface-electrode chip trap" },
        { id: "rod", label: "Rod trap", title: "Four-rod linear trap" },
      ]}
      onChange={(f) => {
        const c = getController();
        if (c) void c.setTrapForm(f);
        else sim.setForm(f);
      }}
    />
  );
}

export function StabilityPanel() {
  const s = useSim((x) => x);
  const d = useDerived();
  const form = useExploration((x) => x.trapForm);
  const sp = SPECIES[s.species];
  const mass = sp.massAmu * AMU;
  const t = d.trap;
  const omegaRf = TWO_PI * (form === "rod" ? s.rodRfHz : SURFACE_TRAP.rfHz);
  const diagram = usePhysics("stabilityDiagram", { qMax: 1.25, points: 120 }, []);

  // The equivalent quadrupole used for the trajectory: for the chip trap, the
  // electrode distance that reproduces the effective q.
  const r0 = form === "rod" ? ROD_TRAP.r0 : Math.sqrt((2 * E_CHARGE * s.surfaceRfVolts) / (mass * Math.max(t.q, 1e-6) * omegaRf * omegaRf));
  const Vrf = form === "rod" ? s.rodRfVolts : s.surfaceRfVolts;
  const period = TWO_PI / omegaRf;
  const trajectory = usePhysics(
    "ionTrajectory",
    t.stable
      ? {
          mass,
          charge: 1,
          r0,
          omegaRf,
          Vrf,
          Udc: form === "rod" ? s.rodDcBias : 0,
          omegaAxial: TWO_PI * s.axialHz,
          stray: [s.stray[0], 0, 0] as [number, number, number],
          x0: [2e-6, 0, 0] as [number, number, number],
          v0: [0, 0, 0] as [number, number, number],
          dt: period / 48,
          steps: 48 * 70,
          stride: 1,
        }
      : null,
    [form, s.species, s.rodRfVolts, s.rodRfHz, s.rodDcBias, s.surfaceRfVolts, s.axialHz, s.stray[0], t.stable],
    60,
  );

  const bound = diagram.data;
  const polygon = useMemo(() => {
    if (!bound) return [];
    const pts: [number, number][] = [];
    for (let i = 0; i < bound.q.length; i += 1) pts.push([bound.q[i]!, bound.upper[i]!]);
    for (let i = bound.q.length - 1; i >= 0; i -= 1) pts.push([bound.q[i]!, bound.lower[i]!]);
    return [{ points: pts, color: "rgba(26, 129, 99, 0.18)" }];
  }, [bound]);

  const wr = TWO_PI * t.radialHz;
  const dcShift = s.stray[0] > 0 && wr > 0 ? (E_CHARGE * s.stray[0]) / (mass * wr * wr) : 0;
  const micromotion = (t.q / 2) * dcShift;
  const aPoint = form === "rod" ? t.a : -2 * (TWO_PI * s.axialHz) ** 2 / omegaRf ** 2;

  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <TrapFormSwitch />
        {form === "rod" ? (
          <>
            <Slider id="rod-v" label="RF amplitude" value={s.rodRfVolts} min={ROD_TRAP.rfVoltsRange[0] + 20} max={ROD_TRAP.rfVoltsRange[1]} step={5} format={(v) => `${v.toFixed(0)} V`} onChange={(v) => sim.set({ rodRfVolts: v })} hint="At the helical resonator output." />
            <Slider id="rod-f" label="RF frequency" value={s.rodRfHz} min={ROD_TRAP.rfRangeHz[0]} max={ROD_TRAP.rfRangeHz[1]} step={0.5e6} format={fmt.mhz} onChange={(v) => sim.set({ rodRfHz: v })} />
            <Slider id="rod-dc" label="DC quadrupole bias" value={s.rodDcBias} min={ROD_TRAP.dcBiasRange[0]} max={ROD_TRAP.dcBiasRange[1]} step={0.05} format={(v) => `${v.toFixed(2)} V`} onChange={(v) => sim.set({ rodDcBias: v })} hint="Shifts a. Large values leave the stable region." />
          </>
        ) : (
          <Slider id="chip-v" label="RF amplitude" value={s.surfaceRfVolts} min={SURFACE_TRAP.rfVoltsRange[0] + 4} max={SURFACE_TRAP.rfVoltsRange[1]} step={1} format={(v) => `${v.toFixed(0)} V`} onChange={(v) => sim.set({ surfaceRfVolts: v })} hint={`On the chip electrodes, ${SURFACE_TRAP.rfHz / 1e6} MHz.`} />
        )}
        <Slider id="axial" label="Axial frequency" value={s.axialHz} min={TRAP.axialRangeHz[0]} max={TRAP.axialRangeHz[1]} step={0.05e6} format={fmt.mhz} onChange={(v) => sim.set({ axialHz: v })} />
        <Slider id="stray" label="Stray field" value={s.stray[0]} min={ROD_TRAP.strayRange[0]} max={ROD_TRAP.strayRange[1]} step={5} format={(v) => `${v.toFixed(0)} V/m`} onChange={(v) => sim.set({ stray: [v, 0, 0] })} hint="A static field pushes the ion off the RF null and adds excess micromotion." />
        <Readouts
          items={[
            { label: "Mathieu q", value: t.q.toFixed(3), note: t.stable ? "Inside the stable region." : "Outside the stable region: the ion is lost." },
            { label: "Secular frequency", value: fmt.mhz(t.radialHz * 1), note: "Lowest-order approximation (Omega / 2) sqrt(a + q^2 / 2)." },
            { label: "Excess micromotion", value: `${(micromotion * 1e9).toFixed(0)} nm`, note: "About (q / 2) times the stray-field displacement." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Mathieu stability diagram with the operating point"
          xLabel="q"
          yLabel="a"
          xDomain={[0, 1.25]}
          yDomain={[-0.5, 1.0]}
          series={bound ? [{ x: bound.q, y: bound.lower, color: "var(--readout)", width: 1.4 }, { x: bound.q, y: bound.upper, color: "var(--readout)", width: 1.4 }] : []}
          polygons={polygon}
          vGuides={[{ value: 0.908, label: "q = 0.908", color: "var(--warn)" }]}
          hGuides={[{ value: 0, color: "var(--line-strong)", dash: "1 0" }]}
          marks={[{ x: t.q, y: aPoint, color: t.stable ? "var(--signal)" : "var(--warn)", label: t.stable ? "operating point" : "unstable" }]}
        />
        <LinePlot
          title="Ion trajectory: secular motion with micromotion at the drive frequency"
          xLabel="time (µs)"
          yLabel="x (µm)"
          series={trajectory.data ? [{ x: Array.from(trajectory.data.t, (v) => v * 1e6), y: Array.from(trajectory.data.x, (v) => v * 1e6), color: "var(--accent)", width: 1.2 }] : []}
          hGuides={[{ value: dcShift * 1e6, label: "stray-field offset", color: "var(--warn)" }]}
        />
      </div>
      <PanelNote>
        Simplified model: lowest-order secular approximation for the frequency; the trajectory is the full time-dependent
        field integrated with RK4. {form === "surface" ? "The chip trap uses an equivalent quadrupole with the same q." : ""}
      </PanelNote>
    </div>
  );
}

export function PotentialPanel() {
  const s = useSim((x) => x);
  const d = useDerived();
  const form = useExploration((x) => x.trapForm);
  const mass = SPECIES[s.species].massAmu * AMU;
  const geo = useMemo(() => surfaceGeometry(), []);
  const axial = useMemo(() => {
    const xs = Array.from({ length: 121 }, (_, i) => (i / 120 - 0.5) * 2.4e-3);
    const ys = xs.map((x) =>
      form === "surface" && d.trap.dcVolts
        ? dcPotentialAt(geo, d.trap.dcVolts, x, 0, geo.height)
        : (0.5 * mass * (TWO_PI * s.axialHz) ** 2 * x * x) / E_CHARGE,
    );
    return { xs: xs.map((x) => x * 1e3), ys };
  }, [form, d.trap.dcVolts, s.axialHz, mass, geo]);
  const radial = useMemo(() => {
    const ys = Array.from({ length: 81 }, (_, i) => (i / 80 - 0.5) * 300e-6);
    const z0 = geo.height;
    const w = TWO_PI * d.trap.radialHz;
    const psi = ys.map((y) =>
      (form === "surface"
        ? pseudopotential(geo, s.surfaceRfVolts, TWO_PI * SURFACE_TRAP.rfHz, mass, 0, y, Math.max(d.trap.heightM ?? z0, 1e-6))
        : 0.5 * mass * w * w * y * y) / E_CHARGE,
    );
    return { y: ys.map((v) => v * 1e6), psi };
  }, [form, s.surfaceRfVolts, d.trap.radialHz, d.trap.heightM, mass, geo]);
  const volts = d.trap.dcVolts;
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <TrapFormSwitch />
        {form === "surface" ? (
          <Slider id="chip-v2" label="RF amplitude" value={s.surfaceRfVolts} min={SURFACE_TRAP.rfVoltsRange[0] + 4} max={SURFACE_TRAP.rfVoltsRange[1]} step={1} format={(v) => `${v.toFixed(0)} V`} onChange={(v) => sim.set({ surfaceRfVolts: v })} />
        ) : (
          <Slider id="rod-v2" label="RF amplitude" value={s.rodRfVolts} min={ROD_TRAP.rfVoltsRange[0] + 20} max={ROD_TRAP.rfVoltsRange[1]} step={5} format={(v) => `${v.toFixed(0)} V`} onChange={(v) => sim.set({ rodRfVolts: v })} />
        )}
        <Slider id="axial2" label="Axial frequency" value={s.axialHz} min={TRAP.axialRangeHz[0]} max={TRAP.axialRangeHz[1]} step={0.05e6} format={fmt.mhz} onChange={(v) => sim.set({ axialHz: v })} hint={form === "surface" ? "The segment voltages are solved for you." : "Set by the endcap voltage."} />
        <Readouts
          items={[
            { label: "Radial frequency", value: fmt.mhz(d.trap.radialHz) },
            { label: "Axial frequency", value: fmt.mhz(s.axialHz) },
            ...(d.trap.heightM ? [{ label: "Ion height above chip", value: `${(d.trap.heightM * 1e6).toFixed(0)} µm`, note: "Where the RF field is zero." }] : []),
            ...(volts ? [{ label: "Largest segment voltage", value: `${Math.max(...Array.from(volts, Math.abs)).toFixed(2)} V`, note: d.trap.dcSaturated ? "The DAC limit is reached." : "Within the DAC range." }] : []),
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot title="Axial potential energy along the trap axis" xLabel="position along axis (mm)" yLabel="U (eV)" series={[{ x: axial.xs, y: axial.ys, color: "var(--readout)", width: 1.8 }]} vGuides={[{ value: 0, color: "var(--line-strong)" }]} />
        <LinePlot title="Radial pseudopotential across the ion" xLabel="y (µm)" yLabel="Ψ (eV)" series={[{ x: radial.y, y: radial.psi, color: "var(--accent)", width: 1.8 }]} />
        {volts ? (
          <LinePlot
            title="DC segment voltages"
            xLabel="segment"
            yLabel="V"
            series={[{ x: Array.from(volts, (_, i) => i + 1), y: Array.from(volts), stems: true, color: "var(--cat-rf)" }]}
            hGuides={[{ value: 0, color: "var(--line-strong)", dash: "1 0" }]}
            height={130}
          />
        ) : null}
      </div>
      <PanelNote>
        Simplified model: {form === "surface" ? "gapless-plane electrode potential (Wesenberg 2008), with the pseudopotential from the time-averaged field." : "analytic quadrupole plus a harmonic endcap well."}
      </PanelNote>
    </div>
  );
}
