import type { StageId } from "./schema";

/**
 * The scale ladder, as data.
 *
 * Descending is not zooming. The machine is about three metres across and an
 * ion's electron cloud is about a nanometre, a span of nine orders of
 * magnitude that no single scene can hold, so each rung is its own normalised
 * scene joined to its parent by a match cut (see `StageManager`). The ladder
 * is a tree: from the trap you can go into the multi-zone chip or into the
 * ion crystal, which are two different journeys out of the same object.
 */
export type RailGroup = {
  title: string;
  roots: string[];
  /** Children to leave out of the group because another group lists them. */
  exclude?: string[];
};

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
  /** Completes "Descend into ..." on the panel's go-inside button. */
  descendLabel: string;
  /** A floor and a horizon are room-scale cues; they are nonsense on a trap. */
  scaleKind: "room" | "micro";
  /**
   * True where the rung earns its place by cutting the subject open rather
   * than by magnifying it. The vacuum chamber's interior is about the size of
   * the chamber, so the ladder says "cut-away" instead of a magnification.
   */
  cutaway?: boolean;
  /** Component list shown in the rail while this stage is mounted. */
  rail: RailGroup[];
};

export const STAGES: StageNode[] = [
  {
    id: "lab",
    parent: null,
    label: "Lab",
    subject: "the installation",
    subjectSize: "~3 m",
    metresPerUnit: 0.4,
    descendLabel: "the lab",
    scaleKind: "room",
    rail: [
      { title: "Vacuum and fields", roots: ["vacuum-chamber"] },
      { title: "Lasers and optics", roots: ["laser-table"] },
      { title: "Imaging", roots: ["imaging-system"] },
      { title: "RF and DC electronics", roots: ["rf-electronics", "dc-electronics"] },
      { title: "Control", roots: ["control-system"] },
      { title: "Support", roots: ["optical-table", "cable-tray"] },
    ],
  },
  {
    id: "vacuum",
    parent: "lab",
    proxyPartId: "vacuum-chamber",
    label: "Vacuum",
    subject: "inside the chamber",
    subjectSize: "~30 cm",
    metresPerUnit: 0.05,
    descendLabel: "the vacuum chamber",
    scaleKind: "micro",
    cutaway: true,
    rail: [
      { title: "Chamber and pumping", roots: ["chamber-body", "ion-pump", "getter-pump", "ion-gauge", "bakeout-jacket"] },
      { title: "Windows and feedthroughs", roots: ["viewports", "feedthroughs"] },
      { title: "Pressure", roots: ["pressure-scale"] },
      { title: "The trap", roots: ["trap-assembly"] },
      { title: "Variant", roots: ["cold-head-variant"] },
    ],
  },
  {
    id: "trap",
    parent: "vacuum",
    proxyPartId: "trap-assembly",
    label: "Trap",
    subject: "the ion trap",
    subjectSize: "~2 mm of electrodes",
    metresPerUnit: 0.0002,
    descendLabel: "the trap",
    scaleKind: "micro",
    rail: [
      { title: "The trap", roots: ["trap-body"] },
      { title: "Loading", roots: ["atom-oven", "photoionization-beams", "loading-region"] },
      { title: "Fields", roots: ["potential-surface", "trap-axis"] },
      { title: "Trapped ions", roots: ["ion-crystal"] },
    ],
  },
  {
    id: "qccd",
    parent: "trap",
    proxyPartId: "trap-body",
    label: "Multi-zone chip",
    subject: "a QCCD chip",
    subjectSize: "~1 cm",
    metresPerUnit: 0.001,
    descendLabel: "the multi-zone chip",
    scaleKind: "micro",
    rail: [
      { title: "Zones", roots: ["qccd-chip"] },
      { title: "Moving ions", roots: ["transport-lane", "waveform-timeline", "coolant-ion"] },
    ],
  },
  {
    id: "chain",
    parent: "trap",
    proxyPartId: "ion-crystal",
    label: "Ion chain",
    subject: "a Coulomb crystal",
    subjectSize: "~50 µm",
    metresPerUnit: 0.000006,
    descendLabel: "the ion chain",
    scaleKind: "micro",
    rail: [
      { title: "The crystal", roots: ["ion-chain"] },
      { title: "Light on the chain", roots: ["cooling-beam", "raman-beams", "addressing-beam", "collection-optics"] },
    ],
  },
  {
    id: "atom",
    parent: "chain",
    proxyPartId: "ion-0",
    label: "Atom",
    subject: "one ion",
    subjectSize: "~1 nm",
    metresPerUnit: 1.5e-10,
    descendLabel: "a single ion",
    scaleKind: "micro",
    rail: [
      { title: "The ion", roots: ["ion-atom"] },
      { title: "Transitions", roots: ["cooling-transition", "repump-transition", "pumping-transition", "qubit-transition", "raman-transition"] },
    ],
  },
];

const BY_ID = new Map<StageId, StageNode>(STAGES.map((entry) => [entry.id, entry]));

export function stageNode(id: StageId | null | undefined): StageNode | undefined {
  return id ? BY_ID.get(id) : undefined;
}

/** Root to `id`, inclusive. The ladder's spine. */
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
 * chain from there. On a branch this is the only thing that works, because
 * "further down the list" stops meaning "further inside".
 */
export function stageRoute(from: StageId, to: StageId): { ascend: number; descend: StageId[] } {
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

/** Cumulative magnification relative to the lab stage. */
export function magnification(id: StageId): number {
  const base = BY_ID.get("lab")!.metresPerUnit;
  const here = BY_ID.get(id)?.metresPerUnit ?? base;
  return base / here;
}
