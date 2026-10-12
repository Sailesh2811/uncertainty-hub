import { buildGraph, type ComponentGraph } from "@lab-sc/data/schema";
import { MACHINE_COMPONENTS } from "@lab-sc/data/components/machine";
import { QUANTUM_COMPONENTS } from "@lab-sc/data/components/quantum";
import { CRYOGENIC_COMPONENTS } from "@lab-sc/data/components/cryogenic";
import { MACHINE_CONTENT } from "@lab-sc/data/content/machine.en";
import { QUANTUM_CONTENT } from "@lab-sc/data/content/quantum.en";
import { CRYOGENIC_CONTENT } from "@lab-sc/data/content/cryogenic.en";

/**
 * The joined component graph, built once.
 *
 * As deeper stages are added their records and content join here, keeping a
 * single addressable graph across every scale — which is what lets a learning
 * module reference `josephson-junction` without caring that its geometry only
 * exists once the user has descended to it.
 */
export const graph: ComponentGraph = buildGraph(
  [...MACHINE_COMPONENTS, ...QUANTUM_COMPONENTS, ...CRYOGENIC_COMPONENTS],
  { ...MACHINE_CONTENT, ...QUANTUM_CONTENT, ...CRYOGENIC_CONTENT },
);

export function component(id: string | null) {
  return id ? (graph.byId.get(id) ?? null) : null;
}

/** Ids of every component that belongs to a stage, for scoping isolation. */
export function stageComponentIds(stage: string): string[] {
  return graph.byStage.get(stage as never) ?? [];
}
