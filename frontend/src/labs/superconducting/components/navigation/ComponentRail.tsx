import { useState } from "react";
import { graph } from "@lab-sc/systems/graph";
import { useExploration } from "@lab-sc/systems/ExplorationStore";
import type { Category, Component } from "@lab-sc/data/schema";

const CATEGORY_VAR: Record<Category, string> = {
  cryogenic: "var(--cat-cryogenic)",
  quantum: "var(--cat-quantum)",
  control: "var(--cat-control)",
  readout: "var(--cat-readout)",
  classical: "var(--cat-classical)",
  interconnect: "var(--cat-interconnect)",
};

type Group = { title: string; roots: string[]; exclude?: string[] };

/**
 * Grouping is presentational and must stay a partition — a component listed
 * under two headings reads as two different things.
 *
 * The rail follows the mounted stage. After descending into the package, the
 * machine's racks are no longer on screen, and continuing to list them would
 * offer the user a selection that cannot be shown.
 */
const GROUPS_BY_STAGE: Record<string, Group[]> = {
  machine: [
    {
      title: "Cryogenic system",
      roots: ["cryostat"],
      // The processor and its shield are the quantum group's subject, even
      // though they physically hang inside the refrigerator.
      exclude: ["qpu-package", "qpu-shield"],
    },
    { title: "Quantum processor", roots: ["qpu-package", "qpu-shield"] },
    { title: "Helium supply", roots: ["gas-handling-system"] },
    {
      title: "Room temperature",
      roots: ["control-electronics", "readout-electronics", "classical-compute"],
    },
  ],
  package: [{ title: "Processor package", roots: ["qpu-package"] }],
  chip: [{ title: "Quantum chip", roots: ["quantum-chip"] }],
  transmon: [{ title: "Transmon qubit", roots: ["transmon-cell"] }],
  junction: [{ title: "Josephson junction", roots: ["josephson-junction"] }],
  cryostat: [
    // The two vessels first. They are where the physics happens and where the
    // two deeper rungs lead, and burying them under a list of plumbing would
    // put the most important parts of this stage below the fold.
    { title: "Where it does the work", roots: ["mixing-chamber-vessel", "still-vessel"] },
    { title: "The circuit between them", roots: ["cold-circuit"] },
  ],
  "mixing-chamber": [{ title: "Mixing chamber", roots: ["mixing-chamber-vessel"] }],
  still: [{ title: "Still", roots: ["still-vessel"] }],
};

/**
 * The keyboard- and screen-reader-accessible route into every component.
 *
 * The 3D markers are the primary way in for a pointer user, but they are
 * invisible to assistive technology and awkward to reach by keyboard. This
 * rail is the equivalent affordance, not a fallback: it exposes the same
 * hierarchy, the same selection, and the same temperatures.
 */
export function ComponentRail({
  onSelect,
  open,
  onClose,
}: {
  onSelect: (id: string) => void;
  /** Mobile only: the rail shares the bottom sheet with the explanation. */
  open: boolean;
  onClose: () => void;
}) {
  const selected = useExploration((s) => s.selected);
  const stage = useExploration((s) => s.stage);
  const groups = GROUPS_BY_STAGE[stage] ?? GROUPS_BY_STAGE.machine!;
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const matches = (node: Component) =>
    !needle ||
    node.name.toLowerCase().includes(needle) ||
    (node.qualifier ?? "").toLowerCase().includes(needle);
  let shown = 0;

  return (
    <aside className="rail surface" aria-label="Machine components" data-open={open}>
      <header className="rail-head">
        <div className="rail-title">
          <span className="eyebrow">Components</span>
          <button type="button" className="sheet-close" onClick={onClose} aria-label="Close list">
            ×
          </button>
        </div>
        <input
          className="rail-search"
          type="search"
          placeholder="Find a part…"
          aria-label="Find a part"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setQuery("");
          }}
        />
      </header>
      <div className="rail-body">
        {groups.map((group) => {
          const rows = group.roots.flatMap((rootId) => {
              const root = graph.byId.get(rootId);
              if (!root) return [];
              const rows = matches(root)
                ? [<Row key={root.id} node={root} selected={selected} onSelect={onSelect} />]
                : [];
              for (const childId of root.children) {
                if (group.exclude?.includes(childId)) continue;
                const child = graph.byId.get(childId);
                if (!child || child.selectable === false) continue;
                // A child may live one rung further in — the package's body
                // and lid are children of the package but are only built once
                // you have descended into it. Listing them from out here
                // offers a selection that cannot be shown.
                if (child.stage !== stage) continue;
                if (!matches(child)) continue;
                rows.push(
                  <Row key={child.id} node={child} selected={selected} onSelect={onSelect} nested={!needle} />,
                );
              }
              return rows;
            });
          shown += rows.length;
          if (rows.length === 0) return null;
          return (
            <div className="rail-group" key={group.title}>
              <span className="eyebrow">{group.title}</span>
              {rows}
            </div>
          );
        })}
        {shown === 0 ? <p className="rail-empty">No part matches “{query}”.</p> : null}
      </div>
      {/* The filter's result, spoken once typing settles on a count. */}
      <p className="sr-only" role="status">
        {needle ? (shown === 1 ? "1 part matches." : `${shown} parts match.`) : ""}
      </p>
    </aside>
  );
}

function Row({
  node,
  selected,
  onSelect,
  nested = false,
}: {
  node: Component;
  selected: string | null;
  onSelect: (id: string) => void;
  nested?: boolean;
}) {
  if (node.selectable === false) return null;
  const temperature = node.temperature;
  return (
    <button
      type="button"
      className={`part${nested ? " child" : ""}`}
      style={{ ["--cat" as string]: CATEGORY_VAR[node.category] }}
      aria-current={selected === node.id}
      onClick={() => onSelect(node.id)}
    >
      <span className="tick" aria-hidden="true" />
      <span className="label">
        <b>{node.name}</b>
        {node.qualifier ? <small>{node.qualifier}</small> : null}
      </span>
      {temperature ? (
        <span className="temp num">
          {temperature.value}
          {temperature.unit ? ` ${temperature.unit}` : ""}
        </span>
      ) : null}
    </button>
  );
}
