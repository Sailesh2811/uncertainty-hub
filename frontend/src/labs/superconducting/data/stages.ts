import type { StageId } from "./schema";

/**
 * The scale ladder, as data.
 *
 * This used to be four separate hardcoded lists — one in the ladder component,
 * one in the sequence director, one inline in `revealComponent`, one of descent
 * labels in the panel — and every one of them assumed the ladder was a straight
 * line. It never had to be: `StageManager` joins stages by `parent` links and
 * only ever refuses to skip a rung, so a tree works unchanged.
 *
 * That matters because the machine really does branch. Descending into the
 * processor and descending into the refrigerator are two different journeys out
 * of the same object, and presenting them as one column would force an ordering
 * on them that the hardware does not have.
 */
export type StageNode = {
  id: StageId;
  parent: StageId | null;
  /** Rung name in the ladder. */
  label: string;
  /** What the rung is of, for the ladder's title attribute. */
  subject: string;
  /** Human-readable extent of the subject. */
  subjectSize: string;
  /** Metres represented by one scene unit in this stage. */
  metresPerUnit: number;
  /** Part id in the PARENT stage that this stage grows out of. */
  proxyPartId?: string;
  /** Completes "Descend into …" on the panel's go-inside button. */
  descendLabel: string;
  /** A floor and a horizon are room-scale cues; they are nonsense on a chip. */
  scaleKind: "room" | "micro";
  /**
   * True where the rung earns its place by cutting the subject open rather
   * than by magnifying it. The refrigerator's internals are nearly the same
   * size as the refrigerator; claiming a magnification would be a lie, and
   * printing "×3" next to a rung that reveals an entire hidden system would
   * undersell it in the other direction. The ladder says "cut-away" instead.
   */
  cutaway?: boolean;
};

export const STAGES: StageNode[] = [
  {
    id: "machine",
    parent: null,
    label: "Machine",
    subject: "the installation",
    subjectSize: "~2 m",
    metresPerUnit: 0.3,
    descendLabel: "the machine",
    scaleKind: "room",
  },

  // ---------------------------------------------------------- the processor
  {
    id: "package",
    parent: "machine",
    proxyPartId: "qpu-package",
    label: "Package",
    subject: "the processor housing",
    subjectSize: "~4 cm",
    metresPerUnit: 0.01,
    descendLabel: "the processor package",
    scaleKind: "micro",
  },
  {
    id: "chip",
    parent: "package",
    proxyPartId: "quantum-chip",
    label: "Chip",
    subject: "the quantum processor",
    subjectSize: "~8 mm",
    metresPerUnit: 0.002,
    descendLabel: "the quantum chip",
    scaleKind: "micro",
  },
  {
    id: "transmon",
    parent: "chip",
    proxyPartId: "transmon-cell",
    label: "Transmon",
    subject: "one qubit",
    subjectSize: "~300 µm",
    metresPerUnit: 0.00005,
    descendLabel: "a single transmon",
    scaleKind: "micro",
  },
  {
    id: "junction",
    parent: "transmon",
    proxyPartId: "josephson-junction",
    label: "Junction",
    subject: "the tunnel barrier",
    subjectSize: "~100 nm",
    metresPerUnit: 0.00000002,
    descendLabel: "the Josephson junction",
    scaleKind: "micro",
  },

  // -------------------------------------------------------- the refrigerator
  {
    id: "cryostat",
    parent: "machine",
    proxyPartId: "dilution-unit",
    label: "Cold circuit",
    subject: "the sealed helium circuit",
    subjectSize: "~0.8 m",
    metresPerUnit: 0.1,
    descendLabel: "the refrigerator",
    scaleKind: "room",
    cutaway: true,
  },
  {
    id: "mixing-chamber",
    parent: "cryostat",
    proxyPartId: "mixing-chamber-vessel",
    label: "Mixing chamber",
    subject: "where the cooling happens",
    subjectSize: "~6 cm",
    metresPerUnit: 0.01,
    descendLabel: "the mixing chamber",
    scaleKind: "micro",
  },
  {
    id: "still",
    parent: "cryostat",
    proxyPartId: "still-vessel",
    label: "Still",
    subject: "what drives the circulation",
    subjectSize: "~6 cm",
    metresPerUnit: 0.01,
    descendLabel: "the still",
    scaleKind: "micro",
  },
];

const BY_ID = new Map<StageId, StageNode>(STAGES.map((entry) => [entry.id, entry]));

export function stageNode(id: StageId | null | undefined): StageNode | undefined {
  return id ? BY_ID.get(id) : undefined;
}

/** Root → `id`, inclusive. The ladder's spine. */
export function stageChain(id: StageId): StageNode[] {
  const chain: StageNode[] = [];
  const guard = new Set<StageId>();
  let cursor: StageId | null | undefined = id;
  while (cursor && !guard.has(cursor)) {
    guard.add(cursor);
    const node = BY_ID.get(cursor);
    if (!node) break;
    chain.unshift(node);
    cursor = node.parent;
  }
  return chain;
}

/** The rungs immediately below `id`. More than one where the ladder branches. */
export function stageChildren(id: StageId): StageNode[] {
  return STAGES.filter((entry) => entry.parent === id);
}

/**
 * How to get from one stage to another.
 *
 * Ascend to the deepest stage the two have in common, then descend the target's
 * chain from there. On a straight ladder this reduces to the index arithmetic
 * it replaces; on a branch it is the only thing that works, because "further
 * down the list" stops meaning "further inside".
 */
export function stageRoute(
  from: StageId,
  to: StageId,
): { ascend: number; descend: StageId[] } {
  const here = stageChain(from);
  const there = stageChain(to);
  let common = 0;
  while (common < here.length && common < there.length && here[common]!.id === there[common]!.id) {
    common += 1;
  }
  return {
    ascend: here.length - common,
    descend: there.slice(common).map((entry) => entry.id),
  };
}

/** Cumulative magnification relative to the machine stage. */
export function magnification(id: StageId): number {
  const base = BY_ID.get("machine")!.metresPerUnit;
  const here = BY_ID.get(id)?.metresPerUnit ?? base;
  return base / here;
}
