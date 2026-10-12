import { TOUR } from "./tour";
import { GATE } from "./gate";
import { LOADING } from "./loading";
import { DEEPER } from "./deeper";
import type { Sequence } from "./types";

/** Guided experiences, by id. Each is a data file; see `types.ts`. */
export const SEQUENCES: Record<string, Sequence> = {
  tour: TOUR,
  gate: GATE,
  loading: LOADING,
  deeper: DEEPER,
};

export function sequence(id: string | null): Sequence | null {
  return id ? (SEQUENCES[id] ?? null) : null;
}

export type { Sequence, Step } from "./types";
