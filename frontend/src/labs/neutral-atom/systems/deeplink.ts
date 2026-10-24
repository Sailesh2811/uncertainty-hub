import { exploration } from "./ExplorationStore";
import { sim } from "./SimulationStore";
import { graph } from "./graph";
import { SPECIES } from "@lab-na/data/atoms";
import { ATOM_IDS, DEFAULT_ATOM, ARRAY, type AtomId } from "@lab-na/config/defaults";
import { STAGES } from "../data/stages";
import { MODULES } from "../data/modules/modules.en";
import { GLOSSARY_BY_ID } from "../data/glossary";
import { SIM_TABS } from "../data/simulations";
import type { LatticeKind } from "@lab-na/physics/lattice";
import { LAB_VIEWS } from "../data/views";
import type { MachineController } from "./MachineController";
import type { SequenceDirector } from "./SequenceDirector";
import type { StageId } from "@lab-na/data/schema";

/**
 * Deep links. The address bar always describes where you are, so a view can be
 * shared or bookmarked and comes back the same:
 *
 *   #/<stage>/<component>?mode=tour&step=3&sim=gate&atom=cs133&lat=kagome&arr=aod&cryo=1&level=physics
 *   #/lab?view=cell           (a named pose from data/views.ts, read only)
 *   #/glossary/rydberg-blockade     #/module/m11-the-cz-gate     #/compare
 *
 * The hash is written (replaceState, so Back is not flooded) when the state
 * changes and read once at start and on every `hashchange`.
 */

type Parsed = {
  stage?: StageId;
  component?: string;
  glossary?: string;
  module?: string;
  compare?: boolean;
  params: URLSearchParams;
};

const LATTICES: LatticeKind[] = ["square", "triangular", "honeycomb", "kagome", "ring", "line"];

export function parseHash(hash: string): Parsed {
  const clean = hash.replace(/^#\/?/, "");
  const [path = "", query = ""] = clean.split("?");
  const parts = path.split("/").filter(Boolean);
  const params = new URLSearchParams(query);
  const out: Parsed = { params };
  if (parts[0] === "glossary") out.glossary = parts[1] ?? "";
  else if (parts[0] === "module") out.module = parts[1];
  else if (parts[0] === "compare") out.compare = true;
  else if (parts[0] && STAGES.some((s) => s.id === parts[0])) {
    out.stage = parts[0] as StageId;
    if (parts[1] && graph.byId.has(parts[1])) out.component = parts[1];
  }
  return out;
}

export function buildHash(): string {
  const e = exploration.get();
  const s = sim.get();
  const params = new URLSearchParams();
  let path = "";
  if (e.glossary !== null) path = e.glossary ? `glossary/${e.glossary}` : "glossary";
  else if (e.compareOpen) path = "compare";
  else if (e.mode === "learn" && e.moduleOpen) path = `module/${e.moduleOpen}`;
  else path = `${e.stage}${e.selected ? `/${e.selected}` : ""}`;
  if (e.sequenceId) {
    params.set("mode", e.sequenceId);
    params.set("step", String(e.sequenceStep + 1));
  } else if (e.mode !== "explore" && e.mode !== "learn") params.set("mode", e.mode);
  if (e.simTab) params.set("sim", e.simTab);
  if (s.atom !== DEFAULT_ATOM) params.set("atom", s.atom);
  if (s.array.kind !== ARRAY.geometry) params.set("lat", s.array.kind);
  if (e.arrayMode !== "slm") params.set("arr", e.arrayMode);
  if (e.cryoLayer) params.set("cryo", "1");
  if (e.loadPath !== "dispenser") params.set("load", e.loadPath);
  if (e.level !== "summary") params.set("level", e.level);
  const q = params.toString();
  return `#/${path}${q ? `?${q}` : ""}`;
}

async function apply(parsed: Parsed, controller: MachineController, director: SequenceDirector | null) {
  const p = parsed.params;
  const atom = p.get("atom") as AtomId | null;
  if (atom && ATOM_IDS.includes(atom) && atom in SPECIES) await controller.setSpecies(atom);
  const lat = p.get("lat") as LatticeKind | null;
  if (lat && LATTICES.includes(lat)) sim.set({ array: { kind: lat } });
  const arr = p.get("arr");
  if (arr === "slm" || arr === "aod") controller.setArrayMode(arr);
  if (p.get("cryo") === "1") controller.setCryoLayer(true);
  const load = p.get("load");
  if (load === "2dmot" || load === "zeeman") controller.setLoadPath(load);
  const level = p.get("level");
  if (level === "engineering" || level === "physics" || level === "mathematics") exploration.set({ level });

  if (parsed.glossary !== undefined && (parsed.glossary === "" || GLOSSARY_BY_ID.has(parsed.glossary))) {
    exploration.set({ glossary: parsed.glossary, compareOpen: false });
    return;
  }
  if (parsed.compare) {
    exploration.set({ compareOpen: true, glossary: null });
    return;
  }
  if (parsed.module && MODULES.some((m) => m.id === parsed.module)) {
    exploration.set({ mode: "learn", moduleOpen: parsed.module, glossary: null, compareOpen: false });
    return;
  }
  const seq = p.get("mode");
  if (seq && director) {
    if (await director.start(seq)) {
      const step = Number(p.get("step"));
      if (step > 1) await director.goTo(step - 1);
      exploration.set({ mode: seq as never });
    }
    return;
  }
  const view = p.get("view");
  if (view && LAB_VIEWS.some((v) => v.id === view)) {
    // A named camera pose on the lab stage (data/views.ts), as the digit
    // keys give; read only, since a pose is not state worth writing back.
    exploration.set({ mode: "explore" });
    await controller.goToView(view);
    return;
  }
  if (parsed.stage) await controller.descendToStage(parsed.stage);
  if (parsed.component) await controller.revealComponent(parsed.component);
  const sm = p.get("sim");
  if (sm && SIM_TABS.some((t) => t.id === sm)) exploration.set({ simTab: sm });
}

/**
 * Starts reading and writing the hash. Returns a stop function. `getDirector`
 * is a getter because the sequence director loads lazily.
 */
export function startDeepLinks(controller: MachineController, getDirector: () => SequenceDirector | null) {
  let writing = false;
  let last = "";
  const write = () => {
    if (writing) return;
    const hash = buildHash();
    if (hash === last) return;
    last = hash;
    window.history.replaceState(null, "", hash);
  };
  const unsubA = exploration.subscribe(write);
  const unsubB = sim.subscribe(write);
  const read = async () => {
    const hash = window.location.hash;
    if (!hash || hash === last) return;
    writing = true;
    last = hash;
    try {
      await apply(parseHash(hash), controller, getDirector());
    } finally {
      writing = false;
      write();
    }
  };
  const onHash = () => void read();
  window.addEventListener("hashchange", onHash);
  void read();
  return () => {
    unsubA();
    unsubB();
    window.removeEventListener("hashchange", onHash);
  };
}
