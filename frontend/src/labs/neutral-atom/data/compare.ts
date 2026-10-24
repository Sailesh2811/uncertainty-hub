import type { ValueClass } from "@lab-na/data/schema";
import { COMPARE_ROWS as ROWS, PLATFORMS as PLATFORM_LIST } from "@site/lib/platformCompare.js";

/**
 * Superconducting qubits, trapped ions and neutral atoms, side by side. The
 * table itself is src/lib/platformCompare.js, shared by all three labs and the
 * /labs page, so a number is changed in one place. This file only gives it
 * the lab's types.
 */
export type CompareSide = { value: string; class: ValueClass; note?: string };

export type PlatformId = "sc" | "ion" | "atom";

export type CompareRow = {
  id: string;
  label: string;
  sc: CompareSide;
  ion: CompareSide;
  atom: CompareSide;
  /** What the differences mean in practice. */
  tradeoff: string;
};

export const COMPARE_ROWS = ROWS as CompareRow[];
export const PLATFORMS = PLATFORM_LIST as { id: PlatformId; name: string; lab: string }[];
