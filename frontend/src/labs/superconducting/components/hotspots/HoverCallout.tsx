import { useCallback } from "react";
import { component } from "@lab-sc/systems/graph";
import { useExploration } from "@lab-sc/systems/ExplorationStore";
import type { Category } from "@lab-sc/data/schema";
import type { MachineController } from "@lab-sc/systems/MachineController";

const CATEGORY_VAR: Record<Category, string> = {
  cryogenic: "var(--cat-cryogenic)",
  quantum: "var(--cat-quantum)",
  control: "var(--cat-control)",
  readout: "var(--cat-readout)",
  classical: "var(--cat-classical)",
  interconnect: "var(--cat-interconnect)",
};

/**
 * The label that tracks a marker on the model.
 *
 * Its position is written by the viewer every frame, not by React — tracking a
 * rotating machine through React state would re-render this subtree sixty
 * times a second for a transform that CSS can do for free. React owns what the
 * callout says; the engine owns where it is.
 */
export function HoverCallout({ controller }: { controller: MachineController | null }) {
  const hovered = useExploration((s) => s.hovered);
  const selected = useExploration((s) => s.selected);
  const id = hovered ?? selected;
  const node = component(id);

  const attach = useCallback(
    (element: HTMLDivElement | null) => {
      controller?.viewer.attachCallout(element);
    },
    [controller],
  );

  if (!node || !controller) return null;

  return (
    <div className="callout" ref={attach} data-side="right" data-vside="below" aria-hidden="true">
      <div className="callout-body" style={{ ["--cat" as string]: CATEGORY_VAR[node.category] }}>
        <b>{node.name}</b>
        <small>{node.content.tagline}</small>
      </div>
    </div>
  );
}
