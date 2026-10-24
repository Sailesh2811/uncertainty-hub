import { COMPARE_ROWS, type CompareSide, type PlatformId } from "@lab-sc/data/compare";
import { exploration } from "@lab-sc/systems/ExplorationStore";

const COLUMNS: { id: PlatformId; title: string }[] = [
  { id: "sc", title: "Superconducting" },
  { id: "ion", title: "Trapped ion" },
  { id: "atom", title: "Neutral atom" },
];

const cls = (c: CompareSide["class"]) => (c === "architecture-dependent" ? "arch-dep" : c);

/**
 * Superconducting qubits against trapped ions and neutral atoms, neutrally,
 * with the trade-offs. The table is shared with the other two labs and the
 * /labs page (src/lib/platformCompare.js), so all four show the same numbers.
 */
export function ComparePanel() {
  return (
    <section className="compare surface" aria-label="Superconducting qubits, trapped ions and neutral atoms compared">
      <header className="stack-head">
        <div>
          <span className="eyebrow">Comparison</span>
          <h2>Superconducting qubits, trapped ions and neutral atoms</h2>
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
