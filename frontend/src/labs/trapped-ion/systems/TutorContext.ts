import { exploration } from "./ExplorationStore";
import { ancestry } from "@lab-ti/data/schema";
import { graph, component } from "./graph";

/**
 * A serialisable snapshot of where the user is and what they are looking at.
 *
 * No AI tutor is implemented here, and none should be until the experience
 * itself is finished. What this does is make one later: the hard part of
 * grounding a tutor in a 3D scene is having a truthful, compact description of
 * the current context to hand it, and that is exactly what this produces.
 *
 * It also has immediate uses that justify it today — it backs the
 * "explain where I am" accessible summary and the deep-link state.
 */
export type TutorSnapshot = {
  mode: string;
  stage: string;
  level: string;
  selected: { id: string; name: string; category: string; tagline: string } | null;
  /** Machine → … → selected, so a tutor can talk about containment. */
  path: { id: string; name: string }[];
  temperature: { value: string; unit?: string; class: string } | null;
  relatedConcepts: string[];
  relatedModules: string[];
  /** Components the user could go to next from here. */
  affordances: { id: string; name: string; relation: "child" | "sibling" | "parent" }[];
};

export function tutorSnapshot(): TutorSnapshot {
  const state = exploration.get();
  const selected = component(state.selected);

  const path = selected ? ancestry(graph, selected.id).map((c) => ({ id: c.id, name: c.name })) : [];

  const affordances: TutorSnapshot["affordances"] = [];
  if (selected) {
    for (const child of selected.children) {
      const node = component(child);
      if (node) affordances.push({ id: node.id, name: node.name, relation: "child" });
    }
    const parent = component(selected.parent);
    if (parent) {
      affordances.push({ id: parent.id, name: parent.name, relation: "parent" });
      for (const sibling of parent.children) {
        if (sibling === selected.id) continue;
        const node = component(sibling);
        if (node) affordances.push({ id: node.id, name: node.name, relation: "sibling" });
      }
    }
  }

  return {
    mode: state.mode,
    stage: state.stage,
    level: state.level,
    selected: selected
      ? {
          id: selected.id,
          name: selected.name,
          category: selected.category,
          tagline: selected.content.tagline,
        }
      : null,
    path,
    temperature: selected?.temperature
      ? {
          value: selected.temperature.value,
          unit: selected.temperature.unit,
          class: selected.temperature.class,
        }
      : null,
    relatedConcepts: selected?.relatedConcepts ?? [],
    relatedModules: selected?.relatedModules ?? [],
    affordances,
  };
}

/** A plain-language version of the snapshot, used as the canvas's ARIA description. */
export function describeContext(): string {
  const snapshot = tutorSnapshot();
  if (!snapshot.selected) {
    return "Nothing is selected. Use the component list to choose a part of the machine.";
  }
  const where = snapshot.path.map((p) => p.name).join(" › ");
  const temp = snapshot.temperature
    ? ` Operating temperature ${snapshot.temperature.value}${snapshot.temperature.unit ? " " + snapshot.temperature.unit : ""} (${snapshot.temperature.class}).`
    : "";
  return `${snapshot.selected.name}. ${snapshot.selected.tagline} Located at ${where}.${temp}`;
}
