import { useMemo, useState } from "react";
import { LinePlot } from "@lab-sc/components/ui/charts/LinePlot";
import { Slider, Readouts, PanelNote, fmt } from "@lab-sc/components/ui/Controls";
import { chargeDispersion, design, fmtFreq } from "@site/components/chapters/figures/transmonMath.js";

/**
 * The transmon from the two knobs a designer has: the junction's critical
 * current (which sets EJ) and the shunt capacitance (which sets EC). The
 * chart is the reason the transmon exists: charge dispersion falls
 * exponentially in the square root of EJ/EC, so a large ratio makes the qubit
 * deaf to stray charge at a modest cost in anharmonicity.
 */
export function TransmonPanel() {
  const [ic, setIc] = useState(30);
  const [c, setC] = useState(80);
  const d = design(ic, c);
  const ratios = useMemo(() => Array.from({ length: 60 }, (_, i) => 1 + i * (119 / 59)), []);
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Slider id="tr-ic" label="Junction critical current" value={ic} min={5} max={100} format={(v) => `${v.toFixed(0)} nA`} onChange={setIc} />
        <Slider id="tr-c" label="Shunt capacitance" value={c} min={20} max={150} format={(v) => `${v.toFixed(0)} fF`} onChange={setC} />
        <Readouts
          items={[
            { label: "Josephson energy EJ", value: `${d.ej.toFixed(1)} GHz` },
            { label: "Charging energy EC", value: `${(d.ec * 1e3).toFixed(0)} MHz` },
            { label: "EJ / EC", value: fmt.num(d.ratio, 1), note: `${d.regime.label}. ${d.regime.note}` },
            { label: "Qubit frequency f01", value: `${d.f01.toFixed(2)} GHz`, note: "sqrt(8 EJ EC) minus EC." },
            { label: "Anharmonicity", value: `${(d.alpha * 1e3).toFixed(0)} MHz`, note: "How far the 1 to 2 transition sits below 0 to 1, which is what lets a pulse address only the qubit." },
            { label: "Charge dispersion", value: fmtFreq(d.dispersion), note: "How far f01 wanders as stray charge moves." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Charge dispersion against EJ/EC"
          xLabel="EJ / EC"
          yLabel="charge dispersion (Hz)"
          yLog
          series={[{ x: ratios, y: ratios.map((r) => chargeDispersion(r * d.ec, d.ec) * 1e9), color: "var(--cat-quantum)", width: 1.8 }]}
          marks={[{ x: d.ratio, y: d.dispersion * 1e9, label: "this design" }]}
          vGuides={[
            { value: 10, label: "box" },
            { value: 50, label: "transmon" },
          ]}
          hGuides={[{ value: 1e4, label: "10 kHz", color: "var(--warn)" }]}
        />
        <p className="hint">
          Raising EJ/EC from 10 to 50 cuts the charge noise by more than a thousand times, while the anharmonicity only
          falls as EC does. That trade is why every superconducting processor in service runs transmons near 50.
        </p>
      </div>
      <PanelNote>Closed forms from Koch et al. (2007), the same ones the hardware chapter uses.</PanelNote>
    </div>
  );
}
