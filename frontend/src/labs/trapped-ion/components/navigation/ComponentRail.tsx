import { useState } from "react";
import { graph } from "@lab-ti/systems/graph";
import { useExploration } from "@lab-ti/systems/ExplorationStore";
import { useSim } from "@lab-ti/systems/SimulationStore";
import { categoryVar } from "@lab-ti/data/categories";
import { stageNode } from "@lab-ti/data/stages";
import type { Component } from "@lab-ti/data/schema";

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
  // The rail follows the mounted stage. After descending, the lab's racks are
  // no longer on screen, and continuing to list them would offer a selection
  // that cannot be shown.
  const groups = stageNode(stage)?.rail ?? [];
  // Only the ions that exist in the current chain are listed.
  const ions = useSim((x) => x.chainSize + (x.coolantIon ? 1 : 0));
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
                const ionIndex = /^ion-(\d+)$/.exec(child.id)?.[1];
                if (ionIndex !== undefined && Number(ionIndex) >= ions) continue;
                // A child may live one rung further in. Listing it from out
                // here offers a selection that cannot be shown.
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
        {shown === 0 && needle ? <p className="rail-empty">No part matches “{query}”.</p> : null}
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
      data-part-id={node.id}
      style={{ ["--cat" as string]: categoryVar(node.category) }}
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
