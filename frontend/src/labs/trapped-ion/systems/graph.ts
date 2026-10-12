import { buildGraph, type ComponentGraph } from "@lab-ti/data/schema";
import { COMPONENTS } from "@lab-ti/data/components";
import { CONTENT } from "@lab-ti/data/content";

/**
 * The joined component graph, built once.
 *
 * One addressable graph across every scale is what lets a learning module
 * reference `ion-atom` without caring that its geometry only exists once the
 * user has descended to it.
 */
export const graph: ComponentGraph = buildGraph(COMPONENTS, CONTENT);

export function component(id: string | null) {
  return id ? (graph.byId.get(id) ?? null) : null;
}
