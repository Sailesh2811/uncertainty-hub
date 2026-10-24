import { useMemo, useState } from "react";
import { LinePlot } from "@lab-sc/components/ui/charts/LinePlot";
import { Slider, Readouts, PanelNote, fmt } from "@lab-sc/components/ui/Controls";
import {
  ALPHA_GHZ,
  BAND_GHZ,
  collidingEdges,
  collisionYield,
  colour,
  fabricate,
  lattices,
  planned,
  rng,
  type Lattice,
} from "@lab-sc/physics/frequencyPlan";

/**
 * Fixed-frequency qubits have to be made at the frequency they were planned
 * at, and fabrication misses by tens of megahertz. A coupled pair whose
 * frequencies land too close, or a step of one anharmonicity apart, cannot be
 * gated cleanly. This is why IBM moved to the heavy-hex lattice: fewer
 * couplers per qubit, fewer pairs that can collide.
 */
export function CollisionsPanel() {
  const [sigma, setSigma] = useState(20);
  const [step, setStep] = useState(70);
  const [seed, setSeed] = useState(1);
  const { heavyHex, square } = useMemo(() => lattices(2, 3), []);
  const hh = collisionYield(heavyHex, step / 1e3, sigma / 1e3);
  const sq = collisionYield(square, step / 1e3, sigma / 1e3);
  const sigmas = useMemo(() => Array.from({ length: 25 }, (_, i) => 2 + i * 4), []);
  const curve = (l: Lattice) => sigmas.map((s) => collisionYield(l, step / 1e3, s / 1e3, 150).yield);
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Slider id="fc-s" label="Fabrication spread" value={sigma} min={2} max={100} format={(v) => `${v.toFixed(0)} MHz`} hint="One standard deviation of where a qubit lands against its target." onChange={setSigma} />
        <Slider id="fc-step" label="Planned step between neighbours" value={step} min={30} max={200} format={(v) => `${v.toFixed(0)} MHz`} onChange={setStep} />
        <Readouts
          items={[
            { label: "Chips with no collision, heavy hex", value: fmt.pct(hh.yield, 0), note: `${heavyHex.nodes.length} qubits, ${heavyHex.edges.length} couplers.` },
            { label: "Chips with no collision, square", value: fmt.pct(sq.yield, 0), note: `${square.nodes.length} qubits, ${square.edges.length} couplers.` },
            { label: "Collisions per chip, heavy hex", value: fmt.num(hh.meanCollisions, 2) },
          ]}
        />
        <div className="btn-row">
          <button type="button" onClick={() => setSeed((s) => s + 1)}>
            Fabricate another chip
          </button>
        </div>
      </div>
      <div className="sim-plots">
        <ChipMap lattice={heavyHex} step={step} sigma={sigma} seed={seed} />
        <LinePlot
          title="Share of chips with no collision against fabrication spread"
          xLabel="spread (MHz)"
          yLabel="collision-free"
          yDomain={[0, 1]}
          series={[
            { x: sigmas, y: curve(heavyHex), color: "var(--cat-quantum)", width: 1.8, label: "heavy hex" },
            { x: sigmas, y: curve(square), color: "var(--text-muted)", width: 1.4, dash: "4 3", label: "square" },
          ]}
          marks={[{ x: sigma, y: hh.yield, label: "now" }]}
          legend
        />
      </div>
      <PanelNote>
        Two of the seven real collision conditions: detuning within {BAND_GHZ * 1e3} MHz of zero or of the anharmonicity ({ALPHA_GHZ * 1e3} MHz).
        Targets come from a greedy colouring; each point is a few hundred simulated chips.
      </PanelNote>
    </div>
  );
}

/** One fabricated heavy-hex patch: colliding couplers drawn in the warning colour. */
function ChipMap({ lattice, step, sigma, seed }: { lattice: Lattice; step: number; sigma: number; seed: number }) {
  const targets = planned(colour(lattice), step / 1e3);
  const freqs = fabricate(targets, sigma / 1e3, rng(seed * 7919));
  const bad = new Set(collidingEdges(freqs, lattice.edges).map(([a, b]) => `${a}-${b}`));
  const xs = lattice.nodes.map((n) => n.x);
  const ys = lattice.nodes.map((n) => n.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const W = 300;
  const k = (W - 24) / (x1 - x0);
  const H = (y1 - y0) * k + 24;
  const px = (x: number) => 12 + (x - x0) * k;
  const py = (y: number) => 12 + (y - y0) * k;
  return (
    <figure className="plot chip-map" aria-label={`One fabricated chip: ${bad.size} colliding coupler${bad.size === 1 ? "" : "s"}`}>
      <figcaption className="eyebrow">One chip from this spread: {bad.size === 0 ? "no collisions" : `${bad.size} colliding coupler${bad.size === 1 ? "" : "s"}`}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-hidden="true">
        {lattice.edges.map(([a, b]) => {
          const on = bad.has(`${a}-${b}`);
          return (
            <line
              key={`${a}-${b}`}
              x1={px(lattice.nodes[a]!.x)}
              y1={py(lattice.nodes[a]!.y)}
              x2={px(lattice.nodes[b]!.x)}
              y2={py(lattice.nodes[b]!.y)}
              stroke={on ? "var(--warn)" : "var(--line-strong)"}
              strokeWidth={on ? 3 : 1.5}
            />
          );
        })}
        {lattice.nodes.map((n, i) => (
          <circle key={i} cx={px(n.x)} cy={py(n.y)} r={4.5} fill="var(--cat-quantum)">
            <title>{`${freqs[i]!.toFixed(3)} GHz`}</title>
          </circle>
        ))}
      </svg>
    </figure>
  );
}
