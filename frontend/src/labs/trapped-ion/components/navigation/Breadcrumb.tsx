import { ancestry } from "@lab-ti/data/schema";
import { graph } from "@lab-ti/systems/graph";
import { useExploration } from "@lab-ti/systems/ExplorationStore";

/**
 * Containment, not history. The trail always reads machine → … → selection,
 * so a user who has descended four levels can see exactly what encloses what
 * and step back out at any level.
 */
export function Breadcrumb({ onSelect }: { onSelect: (id: string) => void }) {
  const selected = useExploration((s) => s.selected);
  if (!selected) return null;
  const chain = ancestry(graph, selected);
  if (chain.length <= 1) return null;

  return (
    <nav className="breadcrumb surface" aria-label="Location in the machine">
      {chain.map((node, index) => (
        <span key={node.id} style={{ display: "contents" }}>
          {index > 0 ? (
            <span className="sep" aria-hidden="true">
              ›
            </span>
          ) : null}
          <button
            type="button"
            aria-current={index === chain.length - 1}
            onClick={() => onSelect(node.id)}
          >
            {node.name}
          </button>
        </span>
      ))}
    </nav>
  );
}
