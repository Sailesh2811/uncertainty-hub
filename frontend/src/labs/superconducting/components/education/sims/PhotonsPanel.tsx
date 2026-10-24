import { useMemo, useState } from "react";
import { LinePlot } from "@lab-sc/components/ui/charts/LinePlot";
import { Slider, Readouts, PanelNote, fmt } from "@lab-sc/components/ui/Controls";
import { nbar, photonsAtQubit, temperatureFromPhotons } from "@site/components/chapters/figures/cryoMath.js";

/**
 * A drive line is a wire from a 300 K room to a 10 mK qubit, and it carries
 * the room's blackbody noise down with the signal. Attenuators at the cold
 * plates absorb it, each one re-emitting only its own, colder noise. Too
 * little attenuation and stray photons dephase the qubit; too much and the
 * signal needs more power, which is heat.
 */
export function PhotonsPanel() {
  const [f, setF] = useState(5);
  const [a4, setA4] = useState(20);
  const [aCp, setACp] = useState(20);
  const [aMxc, setAMxc] = useState(20);
  const atten = { "4K": a4, still: 0, cp: aCp, mxc: aMxc };
  const n = photonsAtQubit(f, atten);
  const tEff = temperatureFromPhotons(f, n);
  const floor = nbar(f, 0.015);
  const xs = useMemo(() => Array.from({ length: 41 }, (_, i) => i), []);
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Slider id="ph-f" label="Drive frequency" value={f} min={3} max={8} format={(v) => `${v.toFixed(1)} GHz`} onChange={setF} />
        <Slider id="ph-4" label="Attenuation at 4 K" value={a4} min={0} max={40} step={1} format={(v) => `${v.toFixed(0)} dB`} onChange={setA4} />
        <Slider id="ph-cp" label="Attenuation at the cold plate" value={aCp} min={0} max={40} step={1} format={(v) => `${v.toFixed(0)} dB`} onChange={setACp} />
        <Slider id="ph-mxc" label="Attenuation at the mixing chamber" value={aMxc} min={0} max={40} step={1} format={(v) => `${v.toFixed(0)} dB`} onChange={setAMxc} />
        <Readouts
          items={[
            { label: "Thermal photons at the qubit", value: fmt.sci(n, 1), note: `The mixing chamber alone would give ${fmt.sci(floor, 1)}.` },
            { label: "Effective line temperature", value: `${(tEff * 1e3).toFixed(0)} mK`, note: "The temperature that would give this many photons." },
            { label: "Total attenuation", value: `${a4 + aCp + aMxc} dB` },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Thermal photons at the qubit against mixing chamber attenuation"
          xLabel="attenuation at the mixing chamber (dB)"
          yLabel="photons"
          yLog
          series={[{ x: xs, y: xs.map((a) => photonsAtQubit(f, { ...atten, mxc: a })), color: "var(--cat-control)", width: 1.8 }]}
          marks={[{ x: aMxc, y: n, label: "now" }]}
          hGuides={[{ value: 1e-3, label: "1e-3", color: "var(--warn)" }]}
        />
        <p className="hint">
          Each 10 dB passes a tenth of the noise from above. Below about one photon in a thousand the line is no longer the
          qubit's problem.
        </p>
      </div>
      <PanelNote>Bose-Einstein occupation at each stage, divided by the attenuation below it; the still has no attenuator here.</PanelNote>
    </div>
  );
}
