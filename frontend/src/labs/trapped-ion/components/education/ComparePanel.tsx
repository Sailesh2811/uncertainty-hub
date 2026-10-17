import { useMemo } from "react";
import { COMPARE_ROWS } from "@lab-ti/data/compare";
import { exploration } from "@lab-ti/systems/ExplorationStore";
import { useSim } from "@lab-ti/systems/SimulationStore";
import { lineRoutingOverhead } from "@lab-ti/physics/circuit";
import { Quantities } from "@lab-ti/components/ui/Quantities";

/**
 * Trapped ions versus superconducting qubits, neutrally, with the trade-offs.
 * The one live row is the connectivity cost of the circuit currently in the
 * composer: how many two-qubit gates it takes with all-to-all coupling and
 * with a nearest-neighbor line.
 */
export function ComparePanel() {
  const circuit = useSim((s) => s.circuit);
  const o = useMemo(() => lineRoutingOverhead({ qubits: circuit.qubits, gates: circuit.gates.filter((g) => g.kind !== "measure") }), [circuit]);
  return (
    <section className="compare surface" aria-label="Trapped ions versus superconducting qubits">
      <header className="stack-head">
        <div>
          <span className="eyebrow">Comparison</span>
          <h2>Trapped ions and superconducting qubits</h2>
        </div>
        <button type="button" className="panel-close" aria-label="Close" onClick={() => exploration.set({ compareOpen: false })}>
          ×
        </button>
      </header>
      <p className="hint">
        Both are real routes to quantum computers, with different strengths. Numbers are typical of published devices, not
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
            <div className="compare-cols">
              <div>
                <span className="eyebrow">Trapped ion</span>
                <p className="num">{row.ion.value}</p>
                <span className={`vclass ${row.ion.class}`}>{row.ion.class === "architecture-dependent" ? "arch-dep" : row.ion.class}</span>
                {row.ion.note ? <small>{row.ion.note}</small> : null}
              </div>
              <div>
                <span className="eyebrow">Superconducting</span>
                <p className="num">{row.sc.value}</p>
                <span className={`vclass ${row.sc.class}`}>{row.sc.class === "architecture-dependent" ? "arch-dep" : row.sc.class}</span>
                {row.sc.note ? <small>{row.sc.note}</small> : null}
              </div>
            </div>
            <p className="prose">{row.tradeoff}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
