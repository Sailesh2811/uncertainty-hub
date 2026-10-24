import { useMemo, useState } from "react";
import { LinePlot } from "@lab-sc/components/ui/charts/LinePlot";
import { Segmented, Slider, Toggle, Readouts, PanelNote, fmt } from "@lab-sc/components/ui/Controls";
import { dispersiveShift, purcellT1Us } from "@site/components/chapters/figures/scMath.js";
import { addedNoisePhotons, readoutError, readoutSnr } from "@site/components/chapters/figures/cryoMath.js";

/** First amplifier noise temperatures, K: near the quantum limit, and a HEMT at 4 K. */
const AMPS = { twpa: 0.3, hemt: 2.5 } as const;
const F_READOUT_GHZ = 7;
const ETA = 0.5;

/**
 * Dispersive readout. The resonator shifts by chi when the qubit flips, and
 * the coupling that makes chi large also lets the qubit decay through the
 * resonator (Purcell). The error then depends on how many photons are sent,
 * for how long, and how much noise the first amplifier adds.
 */
export function ReadoutPanel() {
  const [g, setG] = useState(100);
  const [delta, setDelta] = useState(1500);
  const [alpha, setAlpha] = useState(-250);
  const [kappa, setKappa] = useState(2);
  const [filter, setFilter] = useState(true);
  const [n, setN] = useState(5);
  const [tau, setTau] = useState(0.4);
  const [amp, setAmp] = useState<keyof typeof AMPS>("twpa");
  const chi = dispersiveShift(g, delta, alpha);
  const t1 = purcellT1Us(g, delta, kappa, filter ? 30 : 1);
  const nAdd = addedNoisePhotons(AMPS[amp], F_READOUT_GHZ);
  const snr = readoutSnr(n, kappa, tau, ETA, nAdd);
  const err = readoutError(snr);
  const taus = useMemo(() => Array.from({ length: 50 }, (_, i) => 0.02 + i * 0.04), []);
  const curve = (tempK: number) => taus.map((t) => readoutError(readoutSnr(n, kappa, t, ETA, addedNoisePhotons(tempK, F_READOUT_GHZ))));
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Slider id="ro-g" label="Coupling g" value={g} min={20} max={250} format={(v) => `${v.toFixed(0)} MHz`} onChange={setG} />
        <Slider id="ro-d" label="Detuning, resonator above qubit" value={delta} min={500} max={3000} format={(v) => `${(v / 1e3).toFixed(2)} GHz`} onChange={setDelta} />
        <Slider id="ro-a" label="Anharmonicity" value={alpha} min={-400} max={-100} format={(v) => `${v.toFixed(0)} MHz`} onChange={setAlpha} />
        <Slider id="ro-k" label="Resonator linewidth κ" value={kappa} min={0.3} max={10} log format={(v) => `${v.toFixed(1)} MHz`} onChange={setKappa} />
        <Slider id="ro-n" label="Photons in the resonator" value={n} min={1} max={30} format={(v) => v.toFixed(0)} onChange={setN} />
        <Slider id="ro-t" label="Integration time" value={tau} min={0.05} max={2} format={(v) => `${(v * 1e3).toFixed(0)} ns`} onChange={setTau} />
        <Segmented
          label="First amplifier"
          value={amp}
          options={[
            { id: "twpa", label: "TWPA" },
            { id: "hemt", label: "HEMT only" },
          ]}
          onChange={setAmp}
        />
        <Toggle label="Purcell filter" checked={filter} onChange={setFilter} hint="A band-pass filter on the feedline, here a factor of 30." />
      </div>
      <div className="sim-plots">
        <Readouts
          items={[
            { label: "Dispersive shift chi", value: `${chi.toFixed(2)} MHz`, note: "Readout is fastest when chi is near half the linewidth." },
            { label: "Purcell-limited T1", value: t1 >= 1000 ? `${(t1 / 1e3).toFixed(1)} ms` : `${t1.toFixed(0)} µs` },
            { label: "Added noise photons", value: fmt.num(nAdd, 1) },
            { label: "Signal to noise", value: fmt.num(snr, 2) },
            { label: "Readout error", value: fmt.sci(err, 1) },
          ]}
        />
        <LinePlot
          title="Readout error against integration time"
          xLabel="integration time (µs)"
          yLabel="error"
          yLog
          series={[
            { x: taus, y: curve(AMPS.twpa), color: "var(--cat-readout)", width: 1.8, label: "TWPA" },
            { x: taus, y: curve(AMPS.hemt), color: "var(--text-muted)", width: 1.4, dash: "4 3", label: "HEMT only" },
          ]}
          marks={[{ x: tau, y: Math.max(err, 1e-12), label: "now" }]}
          hGuides={[{ value: 1e-2, label: "1 %", color: "var(--warn)" }]}
          legend
        />
      </div>
      <PanelNote>Schematic SNR with a collection efficiency of 0.5; chi and the Purcell rate as the chapter writes them.</PanelNote>
    </div>
  );
}
