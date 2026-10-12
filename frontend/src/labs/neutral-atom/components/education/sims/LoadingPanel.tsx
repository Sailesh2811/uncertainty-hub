import { LinePlot } from "@lab-na/components/ui/charts/LinePlot";
import { Slider, Segmented, Readouts, PanelNote, fmt } from "@lab-na/components/ui/Controls";
import { sim, useSim } from "../../../systems/SimulationStore";
import { usePhysics } from "@lab-na/hooks/usePhysics";
import { LOADING } from "@lab-na/config/defaults";
import { fillProbability } from "@lab-na/physics/loading";

/**
 * Loading the tweezers. A tweezer loaded from a cold cloud receives a random
 * number of atoms. Light-assisted collisions remove atoms in pairs, so what is
 * left is the parity of the number: zero or one atom, and the fill fraction
 * cannot exceed one half. Enhanced loading breaks that limit by controlling
 * the collisions, at the price of a more complicated sequence.
 */
export function LoadingPanel() {
  const s = useSim((x) => x);
  const l = s.loading;
  const sites = s.array.rows * s.array.cols * s.array.layers;
  const target = Math.max(1, Math.round(sites / 2));
  const args = { sites, meanAtoms: l.meanAtoms, mode: l.mode, trials: 400, target, seed: l.seed };
  const { data } = usePhysics("loadingStats", args, [JSON.stringify(args)], 60);
  const mus = Array.from({ length: 61 }, (_, i) => (i / 60) * 5);
  const p = fillProbability(l.meanAtoms, l.mode);
  const hist = data ? Array.from(data.histogram) : [];
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Segmented label="Loading" value={l.mode} options={[{ id: "collisional", label: "Collisional blockade", title: "Pairs are lost, parity remains" }, { id: "enhanced", label: "Enhanced", title: "Collisions controlled" }]} onChange={(mode) => sim.set({ loading: { mode } })} />
        <Slider id="mu" label="Mean atoms per site in the cloud" value={l.meanAtoms} min={0.1} max={6} step={0.05} format={(v) => v.toFixed(2)} onChange={(v) => sim.set({ loading: { meanAtoms: v } })} hint="Set by the cloud density and the tweezer volume." />
        <div className="btn-row">
          <button type="button" onClick={() => sim.reload()}>Load again</button>
        </div>
        <Readouts
          items={[
            { label: "Fill fraction, predicted", value: fmt.pct(p, 1), note: l.mode === "collisional" ? "(1 − e^(−2μ)) / 2, never above 50 %." : `${fmt.pct(LOADING.enhancedFill, 0)} ceiling for enhanced loading, times (1 − e^(−μ)).` },
            { label: "Fill fraction, simulated", value: data ? fmt.pct(data.fill, 1) : "...", note: data ? `Over 400 loads of ${sites} sites, spread ${fmt.pct(data.fillStd, 1)}, binomial expectation ${fmt.pct(data.fillStdExpected, 1)}.` : undefined },
            { label: `Chance of at least ${target} atoms`, value: data ? fmt.pct(data.probEnough, 1) : "...", note: "Half the sites, enough for a defect-free half-filled target." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <LinePlot
          title="Fill probability against mean atoms per site"
          xLabel="mean atoms per site, μ"
          yLabel="probability a site holds one atom"
          yDomain={[0, 1]}
          series={[
            { x: mus, y: mus.map((m) => fillProbability(m, "collisional")), color: "var(--cat-atom)", width: 1.8, label: "collisional" },
            { x: mus, y: mus.map((m) => fillProbability(m, "enhanced")), color: "var(--cat-laser)", width: 1.8, dash: "5 3", label: "enhanced" },
          ]}
          marks={[{ x: l.meanAtoms, y: p }]}
          hGuides={[{ value: 0.5, label: "one half", color: "var(--signal)" }]}
          legend
        />
        <LinePlot
          title="Number of atoms loaded into the array, over many attempts"
          xLabel="atoms loaded"
          yLabel="probability"
          series={[{ x: hist.map((_, i) => i), y: hist, color: "var(--accent)", width: 1.8, area: true }]}
          vGuides={[{ value: sites * p, label: "mean", color: "var(--signal)" }]}
        />
        <p className="hint">
          The scene shows one draw: filled sites are bright, empty sites are rings. About half are filled, so the next step is to
          find the atoms with a camera and move them into a defect-free block (see Rearrangement).
        </p>
      </div>
      <PanelNote>
        Simplified model: the number of atoms entering a tweezer is Poisson with mean μ, and pair loss leaves its parity. The
        enhanced mode is a fixed ceiling from published experiments, not a model of the collision control.
      </PanelNote>
    </div>
  );
}
