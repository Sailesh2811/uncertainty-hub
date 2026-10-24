import { PartStepper } from "../../../shared/PartStepper";
import { exploration, useExploration, type DetailLevel } from "@lab-na/systems/ExplorationStore";
import { component, graph } from "@lab-na/systems/graph";
import { Quantities } from "@lab-na/components/ui/Quantities";
import { Widget } from "./widgets";
import { categoryVar, CATEGORIES } from "@lab-na/data/categories";
import { stageNode } from "@lab-na/data/stages";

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
 * rather than filled with padding: the absence is information too.
 *
 * Every card answers the same questions in the same place: what it is, why it
 * is in this machine, what its real numbers are, what breaks if it fails, and
 * what it connects to. Live widgets appear at the level where they belong and
 * are declared in the component's data, not chosen here.
 */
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
  const links = (node.connectsTo ?? [])
    .map((id) => graph.byId.get(id))
    .filter((n): n is NonNullable<typeof n> => Boolean(n) && n!.selectable !== false);
  const widgets = (node.widgets ?? []).filter((w) => w.level === active);

  return (
    <section
      className="panel surface"
      aria-label={`About ${node.name}`}
      style={{ ["--cat" as string]: categoryVar(node.category) }}
    >
      <header className="panel-head">
        <span className="cat-chip">{CATEGORIES[node.category].label}</span>
        <div className="title-row">
          <div>
            <h2>{node.name}</h2>
            {node.qualifier ? <span className="qualifier">{node.qualifier}</span> : null}
          </div>
          <button type="button" className="panel-close" onClick={onClose} aria-label="Clear selection">
            ×
          </button>
        </div>
        <PartStepper selected={node.id} onSelect={onSelect} />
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

        {active === "summary" ? (
          <>
            <div className="card-block">
              <span className="eyebrow">Why it is here</span>
              <p className="prose">{node.content.why}</p>
            </div>
            <div className="card-block warn">
              <span className="eyebrow">If it fails</span>
              <p className="prose">{node.content.whatBreaks}</p>
            </div>
          </>
        ) : null}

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

        {widgets.map((w) => (
          <Widget key={w.id} id={w.id} node={node} />
        ))}

        {node.content.simplifiedModel && widgets.length > 0 ? (
          <p className="conceptual-note">
            <strong>Simplified model.</strong> {node.content.simplifiedModel}
          </p>
        ) : null}

        {quantities.length > 0 ? <Quantities items={quantities} /> : null}

        {node.content.conceptualNote ? (
          <p className="conceptual-note">
            <strong>Conceptual model.</strong> {node.content.conceptualNote}
          </p>
        ) : null}

        {links.length > 0 ? (
          <div>
            <span className="eyebrow" style={{ display: "block", marginBottom: 7 }}>
              Connects to
            </span>
            <div className="jump-list">
              {links.map((target) => (
                <button key={target.id} type="button" className="jump" onClick={() => onSelect(target.id)}>
                  {target.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {jumps.length > 0 ? (
          <div>
            <span className="eyebrow" style={{ display: "block", marginBottom: 7 }}>
              Parts nearby
            </span>
            <div className="jump-list">
              {jumps.map((target) => (
                <button key={target.id} type="button" className="jump" onClick={() => onSelect(target.id)}>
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
