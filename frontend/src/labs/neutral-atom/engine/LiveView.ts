import type { Derived, LoadPath, SimState } from "../systems/SimulationStore";

/** What a live view is told whenever the simulation settings or the stage change. */
export type LiveInput = {
  state: SimState;
  derived: Derived;
  /** How the tweezer array is made: a static SLM hologram or crossed AODs. */
  arrayMode: "slm" | "aod";
  loadPath: LoadPath;
  cryo: boolean;
  /** Transition currently hovered in the level diagram, if any. */
  hoveredTransition: string | null;
};

/**
 * A stage's connection to the running simulation.
 *
 * A stage builder that has something that moves or recolours with the physics
 * (the MOT cloud, the atoms' fluorescence, the potential surface, the
 * Rydberg shells) hangs one of these on `root.userData.live`. The controller
 * calls `apply` when the settings change and `update` every frame; the view
 * owns whatever GPU objects it created and frees them in `dispose`.
 */
export interface LiveView {
  apply(input: LiveInput): void;
  /** Per-frame animation. Return true when at rest so the loop can sleep. */
  update?(delta: number): boolean;
  /** Levels for individual beams by id (1 on, about 0.2 dim); null leaves the beams as they are. */
  beamLevels?(): Record<string, number> | null;
  dispose?(): void;
}

export function liveOf(root: { userData: Record<string, unknown> } | null | undefined): LiveView | null {
  return (root?.userData.live as LiveView | undefined) ?? null;
}
