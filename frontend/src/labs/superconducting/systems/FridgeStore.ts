import { useSyncExternalStore } from "react";
import { NOMINAL, solve, type CryoInput, type CryoState } from "@lab-sc/physics/cryoModel";

/**
 * The state of the running refrigerator.
 *
 * Kept apart from `ExplorationStore` for two reasons. It is not exploration
 * state — it survives selection changes and stage changes, because the fridge
 * does not stop running when you look away from it. And the 3D layer reads it
 * to place the phase boundary and set the circulation speed, so it is written
 * by a control and consumed by an animation loop, which is a different traffic
 * pattern from "which part is selected".
 *
 * The derived `CryoState` is recomputed on write rather than on read, so the
 * per-frame consumers never run the solver.
 */
export type FridgeSnapshot = CryoInput & { derived: CryoState };

function derive(input: CryoInput): FridgeSnapshot {
  return { ...input, derived: solve(input) };
}

const initial: FridgeSnapshot = derive(NOMINAL);

let state: FridgeSnapshot = initial;
const listeners = new Set<() => void>();

export const fridge = {
  get(): FridgeSnapshot {
    return state;
  },
  set(patch: Partial<CryoInput>) {
    const next: CryoInput = {
      stillHeaterW: patch.stillHeaterW ?? state.stillHeaterW,
      heatLoadW: patch.heatLoadW ?? state.heatLoadW,
    };
    if (next.stillHeaterW === state.stillHeaterW && next.heatLoadW === state.heatLoadW) return;
    state = derive(next);
    for (const listener of listeners) listener();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  reset() {
    state = initial;
    for (const listener of listeners) listener();
  },
};

/** Subscribes to a slice. The selector must return a stable value. */
export function useFridge<T>(select: (s: FridgeSnapshot) => T): T {
  return useSyncExternalStore(
    fridge.subscribe,
    () => select(state),
    () => select(initial),
  );
}
