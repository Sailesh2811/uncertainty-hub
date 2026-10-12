import { LinePlot } from "@lab-na/components/ui/charts/LinePlot";
import { Slider, Toggle, Readouts, PanelNote, fmt } from "@lab-na/components/ui/Controls";
import { sim, useSim } from "../../../systems/SimulationStore";
import { usePhysics } from "@lab-na/hooks/usePhysics";
import { SPECIES } from "@lab-na/data/atoms";

/**
 * Rydberg physics. An atom excited to a high principal quantum number n has a
 * huge, polarizable electron cloud. Two atoms in such states interact through
 * a van der Waals C6/r^6 shift that grows as n^11, so a drive that is
 * resonant for one atom is shifted off resonance for its neighbor: the
 * blockade. The blockade radius is where the interaction equals the drive,
 * R_b = (C6 / ħΩ)^(1/6). Lifetime grows as n^3 radiatively but blackbody
 * radiation shortens it, which a 4 K cell removes.
 */
/** C6 over hbar in rad m^6/s to the usual GHz um^6. */
const gHzUm6 = (c6: number) => (c6 / (2 * Math.PI)) * 1e36 / 1e9;

export function RydbergPanel() {
  const s = useSim((x) => x);
  const r = s.rydberg;
  const sp = SPECIES[s.atom];
  const args = { atom: s.atom, n: r.n, omegaHz: r.omegaHz, intermediateDetuningHz: r.intermediateDetuningHz, lowerOverUpper: r.lowerOverUpper, cryo: s.cryo };
  const { data } = usePhysics("rydberg", args, [JSON.stringify(args)], 40);
  const um = 1e6;
  const tp = data?.twoPhoton;
  const spacing = s.array.spacingM;
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Slider id="rn" label="Principal quantum number n" value={r.n} min={30} max={100} step={1} format={(v) => String(Math.round(v))} onChange={(v) => sim.set({ rydberg: { n: Math.round(v) } })} hint={`${sp.rydberg.state} is the default for ${sp.symbol}.`} />
        <Slider id="ro" label="Effective Rabi frequency Ω" value={r.omegaHz} min={0.5e6} max={20e6} log format={fmt.hz} onChange={(v) => sim.set({ rydberg: { omegaHz: v } })} />
        <Slider id="rd" label="Intermediate detuning" value={r.intermediateDetuningHz} min={0.2e9} max={5e9} log format={(v) => `${(v / 1e9).toFixed(2)} GHz`} onChange={(v) => sim.set({ rydberg: { intermediateDetuningHz: v } })} hint="Larger means less scattering but more laser power." />
        <Slider id="rlu" label="Lower leg over upper leg" value={r.lowerOverUpper} min={0.5} max={6} log format={(v) => v.toFixed(2)} onChange={(v) => sim.set({ rydberg: { lowerOverUpper: v } })} hint="The two lasers share the effective Rabi frequency; this ratio splits it." />
        <Toggle label="4 K cell" checked={s.cryo} onChange={(v) => sim.set({ cryo: v })} hint="Blackbody radiation at 300 K drives transitions to neighboring Rydberg levels. A 4 K shield removes most of it." />
        <Readouts
          items={[
            { label: "C6 / h", value: data ? `${fmt.sci(gHzUm6(data.c6Here), 2)} GHz µm⁶` : "...", note: "Scales as n to the eleventh power, from an approximate table (see the physics notes)." },
            { label: "Blockade radius R_b", value: data ? `${(data.blockadeRadiusHere * um).toFixed(2)} µm` : "...", note: `(C6/ħΩ)^(1/6). The array spacing is ${(spacing * um).toFixed(1)} µm.` },
            { label: "Neighbors blockaded", value: data ? (data.blockadeRadiusHere > spacing ? `Yes, out to ${(data.blockadeRadiusHere / spacing).toFixed(1)} sites` : "No") : "..." },
            { label: "Lifetime", value: data ? fmt.us(data.lifetime.total) : "...", note: data ? `Radiative ${fmt.us(data.lifetime.radiative)}, blackbody ${fmt.us(data.lifetime.blackbody)}.` : undefined },
            { label: "Orbit radius", value: data ? `${(data.orbitRadius * 1e9).toFixed(0)} nm` : "...", note: data ? `Ground state: ${(data.groundRadius * 1e9).toFixed(2)} nm. About ${(data.orbitRadius / data.groundRadius).toFixed(0)} times larger.` : undefined },
            { label: "Upper laser wavelength", value: data ? `${data.upperLegNm.toFixed(1)} nm` : "...", note: data?.alternative ? `Via 6P3/2: ${data.alternative.lowerNm.toFixed(0)} nm and ${data.alternative.upperNm.toFixed(0)} nm.` : undefined },
            { label: "Laser Rabi frequencies, lower and upper", value: data ? `${fmt.hz(data.legs.lowerHz)} and ${fmt.hz(data.legs.upperHz)}` : "..." },
            { label: "Intermediate scattering", value: tp ? `${fmt.sci(tp.scatterRate, 2)} per s` : "...", note: tp ? `Over a π pulse of ${fmt.us(1 / (2 * r.omegaHz))}: ${fmt.sci(tp.scatterRate / (2 * r.omegaHz), 1)} photons per atom.` : undefined },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot title="C6 against n" xLabel="n" yLabel="C6/h (GHz µm⁶)" yLog series={[{ x: data ? Array.from(data.n) : [], y: data ? Array.from(data.c6, gHzUm6) : [], color: "var(--cat-laser)", width: 1.8 }]} vGuides={[{ value: r.n, color: "var(--signal)" }]} />
        <LinePlot title="Blockade radius against n at the chosen Ω" xLabel="n" yLabel="R_b (µm)" series={[{ x: data ? Array.from(data.n) : [], y: data ? Array.from(data.blockadeRadius, (v) => v * um) : [], color: "var(--cat-atom)", width: 1.8 }]} hGuides={[{ value: spacing * um, label: "site spacing", color: "var(--warn)" }]} vGuides={[{ value: r.n, color: "var(--signal)" }]} />
        <LinePlot
          title="Lifetime against n at 300 K and 4 K"
          xLabel="n"
          yLabel="lifetime (µs)"
          yLog
          series={[
            { x: data ? Array.from(data.n) : [], y: data ? Array.from(data.lifetimeWarm, (v) => v * 1e6) : [], color: "var(--warn)", width: 1.8, label: "300 K" },
            { x: data ? Array.from(data.n) : [], y: data ? Array.from(data.lifetimeCold, (v) => v * 1e6) : [], color: "var(--cat-atom)", width: 1.8, label: "4 K" },
          ]}
          vGuides={[{ value: r.n, color: "var(--signal)" }]}
          legend
        />
        <p className="hint">
          Higher n gives a larger blockade radius and so a stronger interaction at a fixed spacing, but a larger orbit and more
          sensitivity to stray electric fields and to laser noise. Most gates use n between 50 and 80.
        </p>
      </div>
      <PanelNote>
        Simplified model: C6 comes from a table anchored at the 70S state of rubidium and scaled with the effective quantum
        number to the eleventh power, so it is accurate to tens of percent, not to the percent. Lifetimes combine a power
        law radiative term with the blackbody rate. Real C6 depends on the state's angular momentum and on near-degenerate pair states.
      </PanelNote>
    </div>
  );
}
