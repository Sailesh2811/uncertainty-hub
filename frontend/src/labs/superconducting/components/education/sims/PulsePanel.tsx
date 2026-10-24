import { useMemo, useState } from "react";
import { LinePlot } from "@lab-sc/components/ui/charts/LinePlot";
import { Slider, Toggle, Readouts, PanelNote, fmt } from "@lab-sc/components/ui/Controls";
import { leakage, piPulseNs, rabiAngleDeg } from "@site/components/chapters/figures/cryoMath.js";

const T1_US = 150;

/**
 * A gate is a microwave pulse, and the qubit turns at the Rabi frequency for
 * as long as the pulse lasts. Faster pulses fit more gates into a T1, but a
 * pulse whose bandwidth reaches the anharmonicity also drives the 1 to 2
 * transition and leaks out of the qubit. DRAG shapes the pulse to cancel most
 * of that.
 */
export function PulsePanel() {
  const [rabi, setRabi] = useState(25);
  const [alpha, setAlpha] = useState(-250);
  const [drag, setDrag] = useState(true);
  const [tNs, setTNs] = useState(20);
  const pi = piPulseNs(rabi);
  const angle = rabiAngleDeg(rabi, tNs);
  const leak = leakage(rabi, alpha, drag);
  const gates = (T1_US * 1000) / pi;
  const rs = useMemo(() => Array.from({ length: 50 }, (_, i) => 2 + i * 2), []);
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Slider id="pu-r" label="Rabi frequency" value={rabi} min={2} max={100} format={(v) => `${v.toFixed(0)} MHz`} onChange={setRabi} />
        <Slider id="pu-a" label="Anharmonicity" value={alpha} min={-400} max={-100} format={(v) => `${v.toFixed(0)} MHz`} onChange={setAlpha} />
        <Slider id="pu-t" label="Pulse length" value={tNs} min={1} max={200} format={(v) => `${v.toFixed(0)} ns`} onChange={setTNs} />
        <Toggle label="DRAG pulse shaping" checked={drag} onChange={setDrag} />
        <Readouts
          items={[
            { label: "Rotation for this pulse", value: `${(angle % 360).toFixed(0)}°`, note: angle >= 360 ? `${Math.floor(angle / 360)} full turn${angle >= 720 ? "s" : ""} first.` : undefined },
            { label: "Pi pulse (an X gate)", value: `${pi.toFixed(1)} ns` },
            { label: "Leakage to the second excited state", value: fmt.sci(leak, 1) },
            { label: `Pi pulses in one T1 of ${T1_US} µs`, value: Math.round(gates).toLocaleString("en") },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Leakage against Rabi frequency"
          xLabel="Rabi frequency (MHz)"
          yLabel="leakage"
          yLog
          series={[
            { x: rs, y: rs.map((r) => leakage(r, alpha, false)), color: "var(--text-muted)", width: 1.4, dash: "4 3", label: "square pulse" },
            { x: rs, y: rs.map((r) => leakage(r, alpha, true)), color: "var(--cat-control)", width: 1.8, label: "DRAG" },
          ]}
          marks={[{ x: rabi, y: Math.max(leak, 1e-9), label: "now" }]}
          hGuides={[{ value: 1e-3, label: "1e-3", color: "var(--warn)" }]}
          legend
        />
      </div>
      <PanelNote>Leakage is the chapter's schematic (Rabi over anharmonicity, squared), an order of magnitude and not a fit.</PanelNote>
    </div>
  );
}
