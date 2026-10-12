import { useState } from "react";
import { Slider, Segmented, Readouts, PanelNote, fmt } from "@lab-na/components/ui/Controls";
import { sim, useSim } from "../../../systems/SimulationStore";
import { getController } from "../../../systems/controllerRef";
import { usePhysics } from "@lab-na/hooks/usePhysics";
import { physicsJob } from "@lab-na/physics/client";
import type { Algorithm, CostKind } from "@lab-na/physics/rearrange";

/**
 * Rearrangement. A camera finds the atoms, a planner assigns atoms to target
 * sites, and a moving tweezer (or a row and column of AOD tones) carries them
 * there, one batch of parallel moves at a time. Image, plan and move repeat
 * until the target is full; every image can lose atoms, so large targets are
 * less likely to end defect-free. Three planners are compared on the same
 * random loads.
 */
export function RearrangePanel() {
  const s = useSim((x) => x);
  const r = s.rearrange;
  const a = s.array;
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<{ moves: number; batches: number; planTimeS: number; timeS: number; cycles: number; lost: number; defectFree: boolean; feasible: boolean; atoms: number } | null>(null);
  const spec = { kind: a.kind, rows: a.rows, cols: a.cols, spacing: a.spacingM, layers: a.layers };
  const common = { lattice: spec, targetRows: a.targetRows, targetCols: a.targetCols, cost: r.cost, meanAtoms: s.loading.meanAtoms, mode: s.loading.mode };
  const benchArgs = { ...common, trials: 60, seed: 21 };
  const { data: bench, pending: benchPending, progress } = usePhysics("rearrangeBenchmark", benchArgs, [JSON.stringify(benchArgs)], 250);
  const statsArgs = { ...common, algorithm: r.algorithm, trials: r.trials, seed: 31, maxCycles: r.maxCycles };
  const { data: stats } = usePhysics("rearrangeStats", statsArgs, [JSON.stringify(statsArgs)], 250);
  const targets = a.targetRows * a.targetCols;

  const run = async () => {
    setBusy(true);
    try {
      const job = physicsJob("rearrangeRun", { ...common, algorithm: r.algorithm, seed: s.loading.seed, maxCycles: r.maxCycles });
      const res = await job.promise;
      setLast({ moves: res.moves.length, batches: res.batches.length, planTimeS: res.planTimeS, timeS: res.timeS, cycles: res.cycles, lost: res.lost, defectFree: res.defectFree, feasible: res.feasible, atoms: res.atoms });
      await getController()?.playRearrangement({ occupancy: Array.from(res.occupancy), final: Array.from(res.final), target: Array.from(res.target), moves: res.moves, batches: res.batches, planTimeS: res.planTimeS });
      sim.set({ occupancy: Array.from(res.final), target: Array.from(res.target) });
    } finally {
      setBusy(false);
    }
  };
  const algos: { id: Algorithm; label: string; title: string }[] = [
    { id: "greedy", label: "Greedy", title: "Nearest free atom to each site; fast, not optimal" },
    { id: "hungarian", label: "Hungarian", title: "Optimal assignment, O(n³)" },
    { id: "auction", label: "Auction", title: "Optimal assignment by bidding, parallel friendly" },
  ];

  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Slider id="rr" label="Array rows" value={a.rows} min={3} max={40} step={1} format={(v) => String(Math.round(v))} onChange={(v) => sim.set({ array: { rows: Math.round(v) } })} />
        <Slider id="rc" label="Array columns" value={a.cols} min={3} max={40} step={1} format={(v) => String(Math.round(v))} onChange={(v) => sim.set({ array: { cols: Math.round(v) } })} />
        <Slider id="tr" label="Target rows" value={a.targetRows} min={1} max={a.rows} step={1} format={(v) => String(Math.round(v))} onChange={(v) => sim.set({ array: { targetRows: Math.round(v) }, occupancy: s.occupancy, target: null })} />
        <Slider id="tc" label="Target columns" value={a.targetCols} min={1} max={a.cols} step={1} format={(v) => String(Math.round(v))} onChange={(v) => sim.set({ array: { targetCols: Math.round(v) }, occupancy: s.occupancy, target: null })} />
        <Segmented label="Planner" value={r.algorithm} options={algos} onChange={(algorithm) => sim.set({ rearrange: { algorithm } })} />
        <Segmented label="Move cost" value={r.cost} options={[{ id: "euclid", label: "Distance" }, { id: "squared", label: "Distance squared", title: "Favors many short moves" }, { id: "chebyshev", label: "Longest axis", title: "Matches parallel row and column moves" }] as { id: CostKind; label: string; title?: string }[]} onChange={(cost) => sim.set({ rearrange: { cost } })} />
        <Slider id="cyc" label="Image and move rounds" value={r.maxCycles} min={1} max={6} step={1} format={(v) => String(Math.round(v))} onChange={(v) => sim.set({ rearrange: { maxCycles: Math.round(v) } })} />
        <div className="btn-row">
          <button type="button" onClick={() => void run()} disabled={busy || targets > a.rows * a.cols}>{busy ? "Moving..." : "Plan and move atoms"}</button>
          <button type="button" onClick={() => getController()?.stopRearrangement()}>Stop</button>
        </div>
        <Readouts
          items={[
            { label: "Last run", value: last ? (last.defectFree ? "defect-free" : last.feasible ? "defects remain" : "not enough atoms") : "...", note: last ? `${last.atoms} atoms loaded, ${last.moves} moves in ${last.batches} batches, ${last.cycles} rounds, ${last.lost} lost, ${fmt.us(last.timeS)} in total.` : "Press the button to plan one run and watch it in the scene." },
            { label: "Chance of a defect-free target", value: stats ? fmt.pct(stats.pDefectFree, 1) : "...", note: stats ? `${r.trials} trials. Loading gave enough atoms in ${fmt.pct(stats.pEnoughAtoms, 0)} of them.` : undefined },
            { label: "Mean moves, batches", value: stats ? `${stats.meanMoves.toFixed(0)}, ${stats.meanBatches.toFixed(0)}` : "...", note: "Moves in one batch run in parallel." },
            { label: "Mean time, atoms lost", value: stats ? `${fmt.us(stats.meanTimeS)}, ${stats.meanLost.toFixed(1)}` : "..." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <figure className="plot budget" aria-label="Planner comparison">
          <figcaption className="eyebrow">The three planners on the same random loads {benchPending ? `(${Math.round(progress * 100)} %)` : ""}</figcaption>
          <table className="plain">
            <thead>
              <tr><th>Planner</th><th>Total distance</th><th>Moves</th><th>Batches</th><th>Time</th><th>Defect-free</th></tr>
            </thead>
            <tbody>
              {(bench ?? []).map((b) => (
                <tr key={b.algorithm} data-on={b.algorithm === r.algorithm}>
                  <td>{b.algorithm}</td>
                  <td className="num">{(b.totalDistance / a.spacingM).toFixed(0)} sites</td>
                  <td className="num">{b.meanMoves.toFixed(0)}</td>
                  <td className="num">{b.meanBatches.toFixed(0)}</td>
                  <td className="num">{fmt.us(b.meanTimeS)}</td>
                  <td className="num">{fmt.pct(b.pDefectFree, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
        <p className="hint">
          Hungarian and auction find the same minimum total distance; greedy is faster to compute but travels farther. Moves are
          batched so that atoms of one batch share rows and columns, which is what a pair of crossed AODs can do at once. Each
          move can drop the atom, and each image can heat one out, so a bigger target is less likely to be perfect.
        </p>
      </div>
      <PanelNote>
        Simplified model: moves are straight lines at a fixed hop time, with a loss probability per move plus a small one per
        site travelled. Collisions between the paths of parallel moves are avoided by batching, not simulated. Imaging loss
        applies to every round, including the final check.
      </PanelNote>
    </div>
  );
}
