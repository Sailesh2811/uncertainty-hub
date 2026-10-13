import { useSyncExternalStore } from "react";
import type { ComponentId, StageId } from "@lab-na/data/schema";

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

export type ExplorationMode = "explore" | "tour" | "gate" | "loading" | "deeper" | "learn";
export type DetailLevel = "summary" | "engineering" | "physics" | "mathematics";
/** How the tweezer array is made: a static SLM hologram or crossed AODs. */
export type ArrayMode = "slm" | "aod";
export type LoadPath = "dispenser" | "2dmot" | "zeeman";

export type ExplorationState = {
  mode: ExplorationMode;
  stage: StageId;
  selected: ComponentId | null;
  hovered: ComponentId | null;
  /** Explanation depth the user has opened. */
  level: DetailLevel;
  /** 0 assembled → 1 fully exploded, for the current stage. */
  explode: number;
  /** Index into the running sequence, or null when no sequence is playing. */
  sequenceId: string | null;
  sequenceStep: number;
  /** Set while a stage transition is in flight, so the UI can stay out of the way. */
  transitioning: boolean;
  moduleOpen: string | null;
  autoRotate: boolean;
  /** How the array is made on the array stage. */
  arrayMode: ArrayMode;
  /** Whether the optional 4 K cell variant is shown in the vacuum stage. */
  cryoLayer: boolean;
  /** Which loading path is drawn in the vacuum stage: the dispenser alone, a 2D MOT, or a Zeeman slower. */
  loadPath: LoadPath;
  /** Whether the mu-metal shield round the cell is drawn in the lab. */
  shield: boolean;
  /** True while a sequence is advancing on its own. */
  autoplay: boolean;
  /** Bumped each time a step's reading time starts, to restart the progress bar. */
  dwellEpoch: number;
  /** How long the current step stays on screen when auto-playing. */
  dwellMs: number;
  /** True while the reading clock is running (not paused, not travelling). */
  dwelling: boolean;
  /** Transition hovered in the level diagram, lit as a beam in the scene. */
  hoveredTransition: string | null;
  /** The simulation tab open in the dock, or null when the dock is closed. */
  simTab: string | null;
  compareOpen: boolean;
  searchOpen: boolean;
  /** Glossary term being read, or "" for the index, or null when closed. */
  glossary: string | null;
};

const initial: ExplorationState = {
  mode: "explore",
  stage: "lab",
  selected: null,
  hovered: null,
  level: "summary",
  explode: 0,
  sequenceId: null,
  sequenceStep: 0,
  transitioning: false,
  moduleOpen: null,
  autoRotate: true,
  arrayMode: "slm",
  cryoLayer: false,
  loadPath: "dispenser",
  shield: false,
  autoplay: false,
  dwellEpoch: 0,
  dwellMs: 0,
  dwelling: false,
  hoveredTransition: null,
  simTab: null,
  compareOpen: false,
  searchOpen: false,
  glossary: null,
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
