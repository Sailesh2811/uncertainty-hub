import { useSyncExternalStore } from "react";
import type { ComponentId, StageId } from "@lab-sc/data/schema";

/**
 * Application state, outside React.
 *
 * The Anatomy reference keeps everything in `useState` inside two components,
 * which works when there are two components. This app has a rail, a panel, a
 * breadcrumb, a mode bar, a temperature ladder and a module list that all read
 * the same selection, so state lives here and components subscribe to it.
 *
 * `useSyncExternalStore` rather than context: the 3D engine writes to this
 * store from outside React's render cycle (a pointer-up inside the canvas),
 * and this is the API designed for exactly that.
 */

export type ExplorationMode =
  | "explore"
  | "tour"
  | "signal"
  | "helium"
  | "deeper"
  | "learn";
export type DetailLevel = "summary" | "engineering" | "physics" | "mathematics";

export type ExplorationState = {
  mode: ExplorationMode;
  stage: StageId;
  selected: ComponentId | null;
  hovered: ComponentId | null;
  /** Explanation depth the user has opened. */
  level: DetailLevel;
  /** 0 assembled → 1 fully exploded, for the current stage. */
  explode: number;
  /** Stage id currently highlighted in the temperature ladder, if any. */
  temperatureFocus: ComponentId | null;
  /** Index into the running sequence, or null when no sequence is playing. */
  sequenceId: string | null;
  sequenceStep: number;
  /** Set while a stage transition is in flight, so the UI can stay out of the way. */
  transitioning: boolean;
  moduleOpen: string | null;
  autoRotate: boolean;
  /** The outer vacuum can and radiation shields are drawn. */
  shields: boolean;
  /** A guided sequence is advancing on its own. */
  autoplay: boolean;
  /**
   * Bumped each time a step's dwell starts fresh, so the progress bar can
   * restart its animation from zero. Pausing does not bump it.
   */
  dwellEpoch: number;
  /** How long the current step dwells before advancing, in ms. */
  dwellMs: number;
  /** True while the dwell clock is running (not travelling, not paused). */
  dwelling: boolean;
  /** The open simulation tab (data/simulations.ts), or null when the dock is shut. */
  simTab: string | null;
  /** The platform comparison is open in the right column. */
  compareOpen: boolean;
  /** The glossary: null shut, "" the index, otherwise an entry id. */
  glossary: string | null;
  /** The part and term search palette is open. */
  searchOpen: boolean;
};

const initial: ExplorationState = {
  mode: "explore",
  stage: "machine",
  selected: null,
  hovered: null,
  level: "summary",
  explode: 0,
  temperatureFocus: null,
  sequenceId: null,
  sequenceStep: 0,
  transitioning: false,
  moduleOpen: null,
  autoRotate: true,
  shields: false,
  autoplay: false,
  dwellEpoch: 0,
  dwellMs: 0,
  dwelling: false,
  simTab: null,
  compareOpen: false,
  glossary: null,
  searchOpen: false,
};

let state: ExplorationState = initial;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export const exploration = {
  get(): ExplorationState {
    return state;
  },
  set(patch: Partial<ExplorationState>) {
    let changed = false;
    for (const key of Object.keys(patch) as (keyof ExplorationState)[]) {
      if (state[key] !== patch[key]) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
    state = { ...state, ...patch };
    emit();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  reset() {
    state = initial;
    emit();
  },
};

/** Subscribes to a slice. The selector must return a stable value. */
export function useExploration<T>(select: (s: ExplorationState) => T): T {
  return useSyncExternalStore(
    exploration.subscribe,
    () => select(state),
    () => select(initial),
  );
}
