import { exploration, useExploration, type DetailLevel } from "@lab-sc/systems/ExplorationStore";
import { component, graph } from "@lab-sc/systems/graph";
import { Quantities } from "@lab-sc/components/ui/Quantities";
import { EnergyLevels } from "./EnergyLevels";
import { PhaseDiagram } from "./PhaseDiagram";
import { useFridge } from "@lab-sc/systems/FridgeStore";
import type { Category } from "@lab-sc/data/schema";
import { stageNode } from "@lab-sc/data/stages";

const CATEGORY_VAR: Record<Category, string> = {
  cryogenic: "var(--cat-cryogenic)",
  quantum: "var(--cat-quantum)",
  control: "var(--cat-control)",
  readout: "var(--cat-readout)",
  classical: "var(--cat-classical)",
  interconnect: "var(--cat-interconnect)",
};

const LEVELS: { id: DetailLevel; label: string }[] = [
  { id: "summary", label: "Overview" },
  { id: "engineering", label: "Engineering" },
  { id: "physics", label: "Physics" },
  { id: "mathematics", label: "Maths" },
];

/**
 * The explanation panel.
 *
 * Progressive disclosure is the whole point: a first-time reader gets one
 * paragraph of plain language, and the deeper levels are there for someone who
 * wants them. A level that a component genuinely does not have is disabled
 * rather than filled with padding — the absence is information too.
 */
/**
 * Components whose explanation depends on the level structure. The diagram is
 * shown here rather than everywhere, because a picture that appears on every
 * panel stops being read.
 */
const SHOWS_ENERGY_LEVELS = new Set([
  "transmon-cell",
  "josephson-junction",
  "shunt-capacitor",
  "chip-qubits",
]);

/**
 * Components whose explanation is a statement about the phase diagram. Same
 * rule as the energy ladder: shown where it is the subject, not everywhere.
 */
const SHOWS_PHASE_DIAGRAM = new Set([
  "phase-boundary",
  "concentrated-phase",
  "dilute-phase",
  "mixing-chamber-vessel",
  "mixing-chamber-pot",
  "dilution-unit",
]);


export function ComponentPanel({
  onSelect,
  onClose,
  onDescend,
}: {
  onSelect: (id: string) => void;
  onClose: () => void;
  onDescend: (id: string) => void;
}) {
  const selectedId = useExploration((s) => s.selected);
  const level = useExploration((s) => s.level);
  // The diagram plots the live operating point, so the panel and the running
  // machine cannot end up describing different temperatures.
  const mixingChamberK = useFridge((s) => s.derived.mixingChamberK);
  const separated = useFridge((s) => s.derived.separated);
  const node = component(selectedId);

  if (!node) return null;

  const text: Record<DetailLevel, string | undefined> = {
    summary: node.content.summary,
    engineering: node.content.engineering,
    physics: node.content.physics,
    mathematics: node.content.mathematics,
  };
  const active = text[level] ? level : "summary";

  const quantities = [
    ...(node.temperature ? [node.temperature] : []),
    ...(node.quantities ?? []),
    ...(node.content.quantities ?? []),
  ];

  const siblings = node.parent
    ? (graph.byId.get(node.parent)?.children ?? []).filter((id) => id !== node.id)
    : [];
  const jumps = [...node.children, ...siblings]
    .map((id) => graph.byId.get(id))
    .filter((n): n is NonNullable<typeof n> => Boolean(n) && n!.selectable !== false)
    .slice(0, 6);

  return (
    <section
      className="panel surface"
      aria-label={`About ${node.name}`}
      style={{ ["--cat" as string]: CATEGORY_VAR[node.category] }}
    >
      <header className="panel-head">
        <span className="cat-chip">{node.category}</span>
        <div className="title-row">
          <div>
            <h2>{node.name}</h2>
            {node.qualifier ? <span className="qualifier">{node.qualifier}</span> : null}
          </div>
          <button type="button" className="panel-close" onClick={onClose} aria-label="Clear selection">
            ×
          </button>
        </div>
      </header>

      <div className="levels" role="group" aria-label="Explanation depth">
        {LEVELS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            aria-pressed={active === entry.id}
            disabled={!text[entry.id]}
            title={text[entry.id] ? undefined : `No ${entry.label.toLowerCase()} level for this component`}
            onClick={() => exploration.set({ level: entry.id })}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div className="panel-body">
        <p className="prose">{text[active]}</p>

        {node.descendsTo ? (
          <button type="button" className="descend" onClick={() => onDescend(node.id)}>
            <span>
              Go inside
              <small>Descend into {stageNode(node.descendsTo)?.descendLabel ?? node.descendsTo}</small>
            </span>
            <span className="arrow" aria-hidden="true">
              ↓
            </span>
          </button>
        ) : null}

        {SHOWS_ENERGY_LEVELS.has(node.id) && (active === "physics" || active === "mathematics") ? (
          <EnergyLevels />
        ) : null}

        {SHOWS_PHASE_DIAGRAM.has(node.id) && (active === "physics" || active === "mathematics") ? (
          <PhaseDiagram temperatureK={mixingChamberK} separated={separated} />
        ) : null}

        {quantities.length > 0 ? <Quantities items={quantities} /> : null}

        {node.content.conceptualNote ? (
          <p className="conceptual-note">
            <strong>Conceptual model.</strong> {node.content.conceptualNote}
          </p>
        ) : null}

        {jumps.length > 0 ? (
          <div>
            <span className="eyebrow" style={{ display: "block", marginBottom: 7 }}>
              Connected parts
            </span>
            <div className="jump-list">
              {jumps.map((target) => (
                <button
                  key={target.id}
                  type="button"
                  className="jump"
                  onClick={() => onSelect(target.id)}
                >
                  {target.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
