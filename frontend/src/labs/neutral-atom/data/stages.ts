import type { StageId } from "@lab-na/data/schema";

/**
 * The scale ladder, as data.
 *
 * Descending is not zooming. The machine is about three metres across and a
 * rubidium atom's electron cloud is a fraction of a nanometre, a span of ten
 * orders of magnitude that no single scene can hold, so each rung is its own
 * normalised scene joined to its parent by a match cut (see `StageManager`).
 * The ladder is a tree: from the tweezer array you can go into the zoned
 * machine or into a single atom, which are two different journeys out of the
 * same object.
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
  /** A floor and a horizon are room-scale cues; they are nonsense on an array. */
  scaleKind: "room" | "micro";
  /**
   * True where the rung earns its place by cutting the subject open rather
   * than by magnifying it. The cell's interior is about the size of the cell,
   * so the ladder says "cut-away" instead of a magnification.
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
      { title: "Cell and fields", roots: ["glass-cell"] },
      { title: "Lasers and optics", roots: ["laser-table"] },
      { title: "Imaging", roots: ["imaging-system"] },
      { title: "RF and coils", roots: ["rf-electronics", "coil-electronics"] },
      { title: "Control", roots: ["control-system", "control-computer"] },
      { title: "Support", roots: ["optical-table", "cable-tray"] },
    ],
  },
  {
    id: "vacuum",
    parent: "lab",
    proxyPartId: "glass-cell",
    label: "Vacuum",
    subject: "inside the glass cell",
    subjectSize: "~5 cm",
    // The cell at VACUUM_K (10) times the lab, which draws it 2.5 times life size: 0.4 / (2.5 * 10). See geometry/specs/inner.spec.ts.
    metresPerUnit: 0.016,
    descendLabel: "the glass cell",
    scaleKind: "micro",
    cutaway: true,
    rail: [
      { title: "Cell and pumping", roots: ["cell-body"], exclude: ["cell-windows", "feedthroughs", "pressure-scale", "cryogenic-cell", "two-d-mot", "zeeman-slower", "mot-region"] },
      { title: "Windows and feedthroughs", roots: ["cell-windows", "feedthroughs"] },
      { title: "Pressure", roots: ["pressure-scale"] },
      { title: "Variants", roots: ["cryogenic-cell", "two-d-mot", "zeeman-slower"] },
      { title: "The atoms", roots: ["mot-region"] },
    ],
  },
  {
    id: "mot",
    parent: "vacuum",
    proxyPartId: "mot-region",
    label: "MOT",
    subject: "the cold atom cloud",
    subjectSize: "~1 cm of beams",
    // The cell at MOT_K (16) times the lab: 0.4 / (2.5 * 16). See geometry/specs/inner.spec.ts.
    metresPerUnit: 0.01,
    descendLabel: "the MOT region",
    scaleKind: "micro",
    rail: [
      { title: "The cloud", roots: ["mot-cloud"], exclude: ["mot-beams", "d1-beams", "anti-helmholtz-coils", "shim-coils", "quadrupole-field", "vapor-flux", "tweezer-focus"] },
      { title: "Light", roots: ["mot-beams", "d1-beams"] },
      { title: "Fields", roots: ["anti-helmholtz-coils", "shim-coils", "quadrupole-field"] },
      { title: "Loading", roots: ["vapor-flux", "tweezer-focus"] },
    ],
  },
  {
    id: "array",
    parent: "mot",
    proxyPartId: "tweezer-focus",
    label: "Tweezer array",
    subject: "an array of optical tweezers",
    subjectSize: "~20 µm",
    metresPerUnit: 4e-6,
    descendLabel: "the tweezer array",
    scaleKind: "micro",
    rail: [
      { title: "The array", roots: ["tweezer-array"], exclude: ["trapped-atoms", "tweezer-foci", "array-objective", "slm-pattern", "aod-tones", "transport-tweezer", "target-region", "potential-surface", "rydberg-shell", "blockade-sphere", "fluorescence-light"] },
      { title: "Atoms", roots: ["trapped-atoms"] },
      { title: "Light on the array", roots: ["tweezer-foci", "array-objective", "slm-pattern", "aod-tones", "fluorescence-light"] },
      { title: "Moving atoms", roots: ["transport-tweezer", "target-region"] },
      { title: "Trap potential", roots: ["potential-surface"] },
      { title: "Rydberg physics", roots: ["rydberg-shell", "blockade-sphere"] },
    ],
  },
  {
    id: "zones",
    parent: "array",
    proxyPartId: "tweezer-array",
    label: "Zoned machine",
    subject: "storage, entangling and readout zones",
    subjectSize: "~0.5 mm",
    // Drawn at the array's scale from the compiler's zone numbers. See geometry/specs/inner.spec.ts (ZONES_UNIT).
    metresPerUnit: 4e-6,
    descendLabel: "the zoned machine",
    scaleKind: "micro",
    rail: [
      { title: "Zones", roots: ["zoned-array"], exclude: ["storage-zone", "entangling-zone", "readout-zone", "transport-lanes", "global-rydberg-beam", "readout-light", "circuit-timeline"] },
      { title: "Where things happen", roots: ["storage-zone", "entangling-zone", "readout-zone"] },
      { title: "Moving and timing", roots: ["transport-lanes", "circuit-timeline"] },
      { title: "Light on the zones", roots: ["global-rydberg-beam", "readout-light"] },
    ],
  },
  {
    id: "atom",
    parent: "array",
    proxyPartId: "trapped-atoms",
    label: "Atom",
    subject: "one rubidium atom",
    subjectSize: "~1 nm",
    metresPerUnit: 1.5e-10,
    descendLabel: "a single atom",
    scaleKind: "micro",
    rail: [
      { title: "The atom", roots: ["atom-model"], exclude: ["qubit-states", "excited-states", "rydberg-state", "cooling-transition", "repump-transition", "d1-transition", "pumping-transition", "qubit-transition", "raman-transition", "rydberg-transition"] },
      { title: "Levels", roots: ["qubit-states", "excited-states", "rydberg-state"] },
      { title: "Transitions", roots: ["cooling-transition", "repump-transition", "d1-transition", "pumping-transition", "qubit-transition", "raman-transition", "rydberg-transition"] },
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
