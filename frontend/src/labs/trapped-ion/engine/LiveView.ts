import type { Derived, SimState } from "@lab-ti/systems/SimulationStore";

/** What a live view is told whenever the simulation settings or the stage change. */
export type LiveInput = {
  state: SimState;
  derived: Derived;
  form: "rod" | "surface";
  /** Transition currently hovered in the level diagram, if any. */
  hoveredTransition: string | null;
};

/**
 * A stage's connection to the running simulation.
 *
 * A stage builder that has something that moves or recolours with the physics
 * (the trap's potential surfaces, the ions' fluorescence, the animated mode)
 * hangs one of these on `root.userData.live`. The controller calls `apply`
 * when the settings change and `update` every frame; the view owns whatever
 * GPU objects it created and frees them in `dispose`.
 */
export interface LiveView {
  apply(input: LiveInput): void;
  /** Per-frame animation. Return true when at rest so the loop can sleep. */
  update?(delta: number): boolean;
  dispose?(): void;
}

export function liveOf(root: { userData: Record<string, unknown> } | null | undefined): LiveView | null {
  return (root?.userData.live as LiveView | undefined) ?? null;
}
