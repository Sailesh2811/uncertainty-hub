import type { ReactNode } from "react";
import type { Component, WidgetId } from "@lab-na/data/schema";

/**
 * The live widgets a component card can embed. The card asks for them by id
 * (`ComponentRecord.widgets`) and this table says what each one is, so the
 * panel never needs a hardcoded list of components.
 */
const REGISTRY: Partial<Record<WidgetId, (props: { node: Component }) => ReactNode>> = {};

export function registerWidget(id: WidgetId, render: (props: { node: Component }) => ReactNode) {
  REGISTRY[id] = render;
}

export function Widget({ id, node }: { id: WidgetId; node: Component }) {
  const render = REGISTRY[id];
  return render ? <>{render({ node })}</> : null;
}
