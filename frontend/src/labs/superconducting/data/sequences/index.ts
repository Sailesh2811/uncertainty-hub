import { TOUR } from "./tour";
import { SIGNAL } from "./signal";
import { DEEPER } from "./deeper";
import { HELIUM } from "./helium";
import type { Sequence } from "./types";

export const SEQUENCES: Record<string, Sequence> = {
  tour: TOUR,
  signal: SIGNAL,
  deeper: DEEPER,
  helium: HELIUM,
};

export function sequence(id: string | null): Sequence | null {
  return id ? (SEQUENCES[id] ?? null) : null;
}

export type { Sequence, Step } from "./types";
