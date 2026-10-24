import { useMemo, useState } from "react";
import { LinePlot } from "@lab-sc/components/ui/charts/LinePlot";
import { Slider, Readouts, PanelNote } from "@lab-sc/components/ui/Controls";
import { icFromArea, rnFromIc } from "@site/components/chapters/figures/scMath.js";
import { design } from "@site/components/chapters/figures/transmonMath.js";

/**
 * The junction is the one part of the qubit fabrication cannot set exactly.
 * Its critical current goes with the overlap area and the oxide's critical
 * current density, and it is checked at room temperature by its normal
 * resistance (Ambegaokar and Baratoff: Ic Rn is fixed by the gap). A few
 * percent in area is a few percent in EJ and about half that in frequency.
 */
export function JunctionPanel() {
  const [side, setSide] = useState(200);
  const [jc, setJc] = useState(0.8);
  const [c, setC] = useState(80);
  const ic = icFromArea(side, jc);
  const rn = rnFromIc(ic);
  const d = design(ic, c);
  const off = design(icFromArea(side * 1.01, jc), c);
  const sides = useMemo(() => Array.from({ length: 41 }, (_, i) => 100 + i * 7.5), []);
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Slider id="jj-side" label="Junction side" value={side} min={100} max={400} format={(v) => `${v.toFixed(0)} nm`} onChange={setSide} />
        <Slider id="jj-jc" label="Critical current density" value={jc} min={0.2} max={3} format={(v) => `${v.toFixed(2)} µA/µm²`} hint="Set by how long the aluminium is oxidised." onChange={setJc} />
        <Slider id="jj-c" label="Shunt capacitance" value={c} min={20} max={150} format={(v) => `${v.toFixed(0)} fF`} onChange={setC} />
        <Readouts
          items={[
            { label: "Critical current", value: `${ic.toFixed(1)} nA` },
            { label: "Room-temperature resistance", value: `${rn.toFixed(1)} kΩ`, note: "What a probe station measures before the chip is ever cooled." },
            { label: "Qubit frequency", value: `${d.f01.toFixed(3)} GHz` },
            { label: "Shift for 1 % more side length", value: `${((off.f01 - d.f01) * 1e3).toFixed(0)} MHz`, note: "Two percent more area, two percent more EJ, about one percent in frequency." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Qubit frequency against junction side"
          xLabel="junction side (nm)"
          yLabel="f01 (GHz)"
          series={[{ x: sides, y: sides.map((s) => design(icFromArea(s, jc), c).f01), color: "var(--cat-quantum)", width: 1.8 }]}
          marks={[{ x: side, y: d.f01, label: "now" }]}
        />
        <p className="hint">
          Variation of a nanometre or two across a wafer is enough to move a qubit by tens of megahertz, which is the
          spread the Frequency plan tab works against.
        </p>
      </div>
      <PanelNote>Aluminium gap of 180 µeV for Ic Rn; area and current density as the chapter computes them.</PanelNote>
    </div>
  );
}
