import { useMemo } from "react";
import { COMPARE_ROWS, type CompareSide } from "@lab-na/data/compare";
import { exploration } from "@lab-na/systems/ExplorationStore";
import { useSim } from "@lab-na/systems/SimulationStore";
import { compileZoned, connectivityComparison, defaultZoneParams } from "@lab-na/physics/schedule";
import { vacuumLifetime } from "@lab-na/physics/vacuum";
import { Quantities } from "@lab-na/components/ui/Quantities";
import { fmt } from "@lab-na/components/ui/Controls";

/**
 * Neutral atoms, trapped ions and superconducting qubits, side by side, with
 * the trade-offs. The live block is the cost of the circuit currently in the
 * composer on each platform: how many two-qubit gates it takes and roughly
 * how long, using typical gate times for the other two platforms.
 */
const COLUMNS: { id: "atom" | "ion" | "sc"; title: string }[] = [
  { id: "atom", title: "Neutral atom" },
  { id: "ion", title: "Trapped ion" },
  { id: "sc", title: "Superconducting" },
];

const cls = (c: CompareSide["class"]) => (c === "architecture-dependent" ? "arch-dep" : c);

export function ComparePanel() {
  const circuit = useSim((s) => s.circuit);
  const pressure = useSim((s) => s.pressureMbar);
  const depth = useSim((s) => s.tweezer.depthK);
  const rows = useMemo(() => {
    const body = { qubits: circuit.qubits, gates: circuit.gates.filter((g) => g.kind !== "measure") };
    const sched = compileZoned(body, defaultZoneParams(vacuumLifetime(pressure, depth, 300)));
    return connectivityComparison(body, sched.totalTimeS);
  }, [circuit, pressure, depth]);
  return (
    <section className="compare surface" aria-label="Neutral atoms, trapped ions and superconducting qubits compared">
      <header className="stack-head">
        <div>
          <span className="eyebrow">Comparison</span>
          <h2>Neutral atoms, trapped ions and superconducting qubits</h2>
        </div>
        <button type="button" className="panel-close" aria-label="Close" onClick={() => exploration.set({ compareOpen: false })}>
          ×
        </button>
      </header>
      <p className="hint">
        All three are real routes to quantum computers, with different strengths. Numbers are typical of published devices, not
        of any product.
      </p>
      {/* Scrolls on its own, so it takes focus and the arrows can scroll it. */}
      <div className="compare-body" tabIndex={0} role="region" aria-label="Comparison">
        <div className="compare-live">
          <span className="eyebrow">Your circuit in the composer, on each platform</span>
          <Quantities
            items={rows.map((r) => ({
              label: r.platform === "neutral atom" ? "Neutral atom" : r.platform === "trapped ion" ? "Trapped ion" : "Superconducting",
              value: `${r.totalTwoQubitGates} two-qubit gates, ${fmt.us(r.timeS)}`,
              class: "computed" as const,
              note: r.extraSwaps > 0 ? `${r.extraSwaps} SWAPs of 3 gates each. ${r.note}` : r.note,
            }))}
          />
        </div>
        {COMPARE_ROWS.map((row) => (
          <article key={row.id} className="compare-row">
            <h3>{row.label}</h3>
            <div className="compare-cols three">
              {COLUMNS.map((c) => {
                const side = row[c.id];
                return (
                  <div key={c.id}>
                    <span className="eyebrow">{c.title}</span>
                    <p className="num">{side.value}</p>
                    <span className={`vclass ${side.class}`}>{cls(side.class)}</span>
                    {side.note ? <small>{side.note}</small> : null}
                  </div>
                );
              })}
            </div>
            <p className="prose">{row.tradeoff}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
