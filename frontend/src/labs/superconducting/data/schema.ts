/**
 * The content model.
 *
 * Two rules carried over from the Anatomy reference, both of which paid for
 * themselves there:
 *
 *  1. STRUCTURE AND PROSE ARE SEPARATE. `components/*` holds ids, anchors,
 *     camera poses and explode vectors — no sentences. `content/*` holds the
 *     explanations, keyed by the same ids. They are joined at module load, so
 *     a missing explanation is a type error rather than an empty panel.
 *
 *  2. NOTHING EDUCATIONAL LIVES IN A COMPONENT. Rendering code reads this
 *     data; it never embeds it.
 *
 * One rule specific to this subject: every number carries an explicit class.
 * Superconducting quantum computers differ substantially between labs and
 * generations, so presenting one machine's numbers as universal facts would
 * be misleading. `Quantity` makes the claim's status unavoidable at the point
 * of authoring.
 */

export type ComponentId = string;
export type ConceptId = string;
export type ModuleId = string;
/**
 * The stages of the scale ladder. This is a tree, not a line: `package` and
 * `cryostat` are both children of `machine`, and `mixing-chamber` and `still`
 * are siblings inside the refrigerator. `data/stages.ts` holds the shape.
 */
export type StageId =
  | "machine"
  | "cryostat"
  | "mixing-chamber"
  | "still"
  | "package"
  | "chip"
  | "transmon"
  | "junction";

export type Category =
  | "cryogenic"
  | "quantum"
  | "control"
  | "readout"
  | "classical"
  | "interconnect";

/**
 * How a number should be read.
 *  - `typical`               representative of current devices, but not a constant
 *  - `approximate`           right to an order of magnitude / rounded
 *  - `architecture-dependent` varies materially between designs and vendors
 *  - `illustrative`          chosen to make a point; not a measurement
 *  - `computed`              worked out live by a simulation from its sliders
 */
export type ValueClass = "computed" | "typical" | "approximate" | "architecture-dependent" | "illustrative";

export type Quantity = {
  label: string;
  value: string;
  unit?: string;
  class: ValueClass;
  note?: string;
};

export type Vec3 = [number, number, number];

export type CameraPose = {
  /** Camera position, in the owning stage's coordinate space. */
  position: Vec3;
  /** Orbit target. */
  target: Vec3;
  fov?: number;
};

/**
 * Progressive disclosure.
 *
 * Only `summary` is structurally required. The deeper levels appear where they
 * add something real — a network switch does not have a physics level, and
 * inventing one to fill four tabs is exactly the padding this project is
 * trying to avoid.
 *
 * Depth is instead required *by role*: `scripts/check-content.ts` fails the
 * build if a component that anchors a learning module, or that the user can
 * descend into, is missing its engineering or physics level. That puts the
 * obligation where it belongs — on the components carrying the curriculum.
 */
export type Explanation = {
  summary: string;
  engineering?: string;
  physics?: string;
  mathematics?: string;
};

export type ComponentRecord = {
  id: ComponentId;
  name: string;
  /** Short qualifier shown beside the name, e.g. "50 K stage". */
  qualifier?: string;
  category: Category;
  stage: StageId;
  parent: ComponentId | null;
  children: ComponentId[];
  /** Where the annotation marker sits. `object` follows the part when exploded. */
  anchor:
    | { kind: "object"; partId: ComponentId; offset?: Vec3 }
    | { kind: "local"; position: Vec3 };
  /** Where the camera goes when this component is focused. Omit to auto-frame. */
  camera?: CameraPose;
  /** Direction and distance this part travels in an exploded view. */
  explode?: { axis: Vec3; distance: number; order: number };
  temperature?: Quantity;
  quantities?: Quantity[];
  /** The stage entered when the user drills into this component. */
  descendsTo?: StageId;
  relatedConcepts?: ConceptId[];
  relatedModules?: ModuleId[];
  /** False for structural groups that should not be clicked directly. */
  selectable?: boolean;
  /**
   * Shown as an annotation on the establishing view. Markers are curated
   * rather than exhaustive: annotating all 35 components at once turns the
   * machine into a pincushion and hides the structure it is meant to reveal.
   * Children appear as markers once their parent is selected.
   */
  overview?: boolean;
};

export type ContentRecord = Explanation & {
  /** One line, shown in the hover callout. Must fit on two lines at 320px. */
  tagline: string;
  quantities?: Quantity[];
  /** Flags a diagram or model as conceptual rather than dimensionally accurate. */
  conceptualNote?: string;
};

/** Structure joined with prose — the shape components actually consume. */
export type Component = ComponentRecord & { content: ContentRecord };

export type ComponentGraph = {
  byId: Map<ComponentId, Component>;
  roots: ComponentId[];
  byStage: Map<StageId, ComponentId[]>;
};

/**
 * Joins structure with prose and indexes the result.
 *
 * Throws on a missing explanation rather than rendering a blank panel: an
 * unexplained component is a content bug, and failing loudly in development is
 * what keeps the curriculum honest as it grows.
 */
export function buildGraph(
  records: ComponentRecord[],
  content: Record<ComponentId, ContentRecord>,
): ComponentGraph {
  const byId = new Map<ComponentId, Component>();
  const byStage = new Map<StageId, ComponentId[]>();

  for (const record of records) {
    const prose = content[record.id];
    if (!prose) {
      throw new Error(`[content] no explanation for component "${record.id}"`);
    }
    byId.set(record.id, { ...record, content: prose });
    const list = byStage.get(record.stage) ?? [];
    list.push(record.id);
    byStage.set(record.stage, list);
  }

  const roots = records.filter((record) => record.parent === null).map((record) => record.id);
  return { byId, roots, byStage };
}

/** Walks from a component up to the machine root. Powers the breadcrumb. */
export function ancestry(graph: ComponentGraph, id: ComponentId): Component[] {
  const chain: Component[] = [];
  let current = graph.byId.get(id);
  const guard = new Set<ComponentId>();
  while (current && !guard.has(current.id)) {
    guard.add(current.id);
    chain.unshift(current);
    current = current.parent ? graph.byId.get(current.parent) : undefined;
  }
  return chain;
}

/** Every descendant id of `id`, depth-first, excluding itself. */
export function descendants(graph: ComponentGraph, id: ComponentId): ComponentId[] {
  const out: ComponentId[] = [];
  const walk = (current: ComponentId) => {
    const node = graph.byId.get(current);
    if (!node) return;
    for (const child of node.children) {
      out.push(child);
      walk(child);
    }
  };
  walk(id);
  return out;
}
