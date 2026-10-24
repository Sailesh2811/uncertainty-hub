import { useMemo } from "react";
import { COMPARE_ROWS, type CompareSide, type PlatformId } from "@lab-ti/data/compare";
import { exploration } from "@lab-ti/systems/ExplorationStore";
import { useSim } from "@lab-ti/systems/SimulationStore";
import { lineRoutingOverhead } from "@lab-ti/physics/circuit";
import { Quantities } from "@lab-ti/components/ui/Quantities";

const COLUMNS: { id: PlatformId; title: string }[] = [
  { id: "ion", title: "Trapped ion" },
  { id: "sc", title: "Superconducting" },
  { id: "atom", title: "Neutral atom" },
];

const cls = (c: CompareSide["class"]) => (c === "architecture-dependent" ? "arch-dep" : c);

/**
 * Trapped ions against superconducting qubits and neutral atoms, neutrally,
 * with the trade-offs. The table is shared with the other labs and the /labs
 * page (src/lib/platformCompare.js).
 * The one live row is the connectivity cost of the circuit currently in the
 * composer: how many two-qubit gates it takes with all-to-all coupling and
 * with a nearest-neighbor line.
 */
export function ComparePanel() {
  const circuit = useSim((s) => s.circuit);
  const o = useMemo(() => lineRoutingOverhead({ qubits: circuit.qubits, gates: circuit.gates.filter((g) => g.kind !== "measure") }), [circuit]);
  return (
    <section className="compare surface" aria-label="Trapped ions, superconducting qubits and neutral atoms compared">
      <header className="stack-head">
        <div>
          <span className="eyebrow">Comparison</span>
          <h2>Trapped ions, superconducting qubits and neutral atoms</h2>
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
          <span className="eyebrow">Your circuit in the composer</span>
          <Quantities
            items={[
              { label: "Two-qubit gates, ion chain", value: String(o.allToAll), class: "computed", note: "Any pair is directly coupled." },
              { label: "Two-qubit gates, nearest-neighbor line", value: String(o.line), class: "computed", note: `${o.swaps} SWAPs of 3 gates each.` },
            ]}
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
