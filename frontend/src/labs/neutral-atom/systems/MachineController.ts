import * as THREE from "three";
import { Viewer } from "@lab-na/engine/Viewer";
import { CameraDirector } from "@lab-na/engine/CameraDirector";
import { HighlightController } from "@lab-na/engine/HighlightController";
import { ExplodeController, type ExplodeRule } from "@lab-na/engine/ExplodeController";
import { StageManager, type StageModule } from "@lab-na/engine/StageManager";
import { SignalRunner } from "@lab-na/engine/SignalRunner";
import { BeamLayer } from "@lab-na/engine/BeamLayer";
import { SIGNAL_PATHS } from "../data/sequences/paths";
import { STAGES, stageNode, stageRoute } from "../data/stages";
import { categoryColor } from "@lab-na/data/categories";
import type { LaserId } from "@lab-na/data/lasers";
import type { HotspotSpec } from "@lab-na/engine/HotspotLayer";
import { exploration, type ArrayMode, type LoadPath } from "./ExplorationStore";
import { sim } from "./SimulationStore";
import { liveOf } from "../engine/LiveView";
import { simulate, probabilities, type Circuit } from "@lab-na/physics/circuit";
import type { ZonedEvent } from "@lab-na/physics/schedule";
import { prefersReducedMotion } from "@lab-na/systems/motion";
import { SPECIES } from "@lab-na/data/atoms";
import type { AtomId } from "@lab-na/config/defaults";
import { FLOOR_Y } from "@lab-na/geometry/specs/lab.spec";
import { LAB_VIEWS } from "@lab-na/data/views";
import { graph, component } from "./graph";
import { describeContext } from "./TutorContext";
import type { ComponentId, StageId } from "@lab-na/data/schema";
import type { ArrayView, PlayMoves } from "../geometry/builders/array";
import type { ZonesView } from "../geometry/builders/zones";

/**
 * One dynamic import per stage.
 *
 * Kept as an explicit switch rather than a computed path so the bundler can see
 * every chunk statically. The point of the split is that a visitor who never
 * descends past the lab downloads none of the cell, the cloud, the array or
 * the atom.
 */
async function loadStage(id: StageId): Promise<StageModule> {
  switch (id) {
    case "lab": {
      const m = await import("../geometry/builders/lab");
      return { build: m.buildLab, home: m.LAB_HOME };
    }
    case "vacuum": {
      const m = await import("../geometry/builders/vacuum");
      return { build: () => m.buildVacuum({ cryoLayer: exploration.get().cryoLayer, loadPath: exploration.get().loadPath }), home: m.VACUUM_HOME };
    }
    case "mot": {
      const m = await import("../geometry/builders/mot");
      return { build: m.buildMot, home: m.MOT_HOME };
    }
    case "array": {
      const m = await import("../geometry/builders/array");
      return { build: m.buildArray, home: m.ARRAY_HOME };
    }
    case "zones": {
      const m = await import("../geometry/builders/zones");
      return { build: m.buildZones, home: m.ZONES_HOME };
    }
    case "atom": {
      const m = await import("../geometry/builders/atom");
      return { build: m.buildAtom, home: m.ATOM_HOME };
    }
    default:
      throw new Error(`[stage] no builder for "${id}"`);
  }
}

/**
 * Binds the engine to the content graph.
 *
 * This is the only place that knows both "what a component means" and "what a
 * Three.js object is". Keeping that knowledge in one object is what allows the
 * engine to stay subject-agnostic and the React layer to stay declarative:
 * the UI calls `select(id)` and this decides what the camera, the highlight
 * and the hotspots should do about it.
 */
export class MachineController {
  readonly viewer: Viewer;
  readonly camera: CameraDirector;
  readonly highlight: HighlightController;
  readonly explode: ExplodeController;
  readonly stages: StageManager;
  readonly signal: SignalRunner;
  readonly beams: BeamLayer;

  private stage: StageId = "lab";
  private disposed = false;
  private unsubscribers: (() => void)[] = [];
  private lastTransition: string | null = null;

  constructor(container: HTMLElement) {
    this.viewer = new Viewer(container, {
      onHover: (id) => this.handleHover(id),
      onSelect: (id) => this.handleSelect(id),
      onInstance: (id, instance) => this.handleInstance(id, instance),
      onEscape: () => this.clearSelection({ returnHome: true }),
    });
    this.camera = new CameraDirector(
      this.viewer.camera,
      this.viewer.controls,
      this.viewer.scheduler,
      this.viewer.registry,
    );
    this.highlight = new HighlightController(this.viewer.registry, this.viewer.scheduler);
    this.explode = new ExplodeController(this.viewer.registry, this.viewer.scheduler);
    this.signal = new SignalRunner(this.viewer.scene, this.viewer.registry, this.viewer.scheduler);
    this.viewer.addAnimator(this.signal);
    this.beams = new BeamLayer(this.viewer.scheduler);
    this.viewer.addAnimator(this.beams);
    // The running simulation drives whatever the mounted stage has that moves
    // with the physics. The stage's live view is looked up each frame, so a
    // stage swap needs no re-registration.
    this.viewer.addAnimator({ update: (delta) => liveOf(this.stages?.rootObject)?.update?.(delta) ?? true });
    this.unsubscribers.push(sim.subscribe(() => this.applyLive()));
    this.unsubscribers.push(
      exploration.subscribe(() => {
        const hovered = exploration.get().hoveredTransition;
        if (hovered === this.lastTransition) return;
        this.lastTransition = hovered;
        this.lightTransition(hovered);
        this.applyLive();
      }),
    );
    this.stages = new StageManager(
      this.viewer.scene,
      this.viewer.registry,
      this.viewer.scheduler,
      this.camera,
      this.viewer.camera,
      {
        onStageChange: (stage) => this.onStageChanged(stage),
        onTransition: (active) => exploration.set({ transitioning: active }),
      },
    );

    // A user grabbing the model should always win over an in-flight move.
    this.viewer.controls.addEventListener("start", this.onUserGrab);

    // GPU accounting, for verification only. Leaks in a Three.js app are
    // invisible until they are fatal, so the numbers have to be observable —
    // but this is not a production surface, hence the explicit opt-in.
    if (new URLSearchParams(window.location.search).has("probe")) {
      (window as unknown as Record<string, unknown>).__controller = this;
      (window as unknown as Record<string, unknown>).__renderInfo = () => ({
        geometries: this.viewer.renderer.info.memory.geometries,
        textures: this.viewer.renderer.info.memory.textures,
        programs: this.viewer.renderer.info.programs?.length ?? 0,
        calls: this.viewer.renderer.info.render.calls,
        stage: this.stages.current,
      });
    }
  }

  private onUserGrab = () => {
    if (this.camera.isMoving) this.camera.cancel();
  };

  /**
   * Registers every scale-ladder stage and mounts the outermost one.
   *
   * Only the lab is built now. Deeper stages carry their builder but are not
   * invoked until the user actually descends, so nothing below the chamber
   * costs anything at load.
   */
  async initialise() {
    for (const node of STAGES) {
      this.stages.register({
        id: node.id,
        parent: node.parent ?? undefined,
        proxyPartId: node.proxyPartId,
        load: () => loadStage(node.id),
        metresPerUnit: node.metresPerUnit,
        subjectSize: node.subjectSize,
      });
    }

    await this.stages.mountRoot("lab");
    this.viewer.environment.addFloor(FLOOR_Y, 120);
    // The room is measured from the equipment, so it fits whatever the stage
    // builds; see shared/roomShell.ts.
    const equipment = this.stages.mountedRoot;
    if (equipment) {
      this.viewer.environment.addRoom({
        bounds: new THREE.Box3().setFromObject(equipment),
        floorY: FLOOR_Y,
        metresPerUnit: stageNode("lab")?.metresPerUnit ?? 0.4,
        dressing: "laser",
      });
    }
  }

  /**
   * Descends into a component's stage.
   *
   * If the target is more than one rung down, every intermediate stage is
   * played in turn rather than skipped: a jump from the lab straight to the
   * atom would discard exactly the containment the descent exists to teach.
   * The first hop grows out of the component the user chose (atom 12, not always
   * atom 0).
   */
  async descendInto(id: ComponentId): Promise<boolean> {
    const record = component(id);
    if (!record?.descendsTo) return false;
    const path = this.stages.pathTo(record.descendsTo);
    let moved = false;
    for (const stage of path) {
      const ok = await this.stages.descend(stage, { proxyPartId: moved ? undefined : id });
      if (!ok) return moved;
      moved = true;
    }
    return moved;
  }

  async ascend(): Promise<boolean> {
    return this.stages.ascend();
  }

  /** Ascends `steps` rungs, playing every match cut rather than skipping. */
  async ascendBy(steps: number): Promise<boolean> {
    let moved = false;
    for (let i = 0; i < steps; i += 1) {
      const ok = await this.stages.ascend();
      if (!ok) return moved;
      moved = true;
    }
    return moved;
  }

  /**
   * Travels to a stage by id, from wherever the user currently is.
   *
   * The ladder offers the rungs below you as buttons, and from the trap that is
   * two different journeys, so this has to be able to climb out of one branch
   * and down the other, not merely step down a list.
   */
  async descendToStage(id: StageId): Promise<boolean> {
    const route = stageRoute(this.stages.current ?? "lab", id);
    let moved = false;
    if (!(await this.ascendBy(route.ascend)) && route.ascend > 0) return false;
    moved = route.ascend > 0;
    for (const stage of route.descend) {
      const ok = await this.stages.descend(stage);
      if (!ok) return moved;
      moved = true;
    }
    return moved;
  }

  /**
   * Brings a component into view wherever it lives on the scale ladder.
   *
   * This is what makes "Show in machine" a real promise rather than a
   * breadcrumb update: a module about a single atom has to actually
   * take the reader several stages down, playing every transition, and only
   * then frame the part. Selecting without arriving would leave the panel
   * describing something that is not on screen.
   */
  async revealComponent(id: ComponentId): Promise<boolean> {
    const record = component(id);
    if (!record) return false;

    if (this.stages.current !== record.stage) {
      await this.descendToStage(record.stage);
    }

    if (!this.viewer.registry.has(id) && record.anchor.kind === "object"
        && !this.viewer.registry.has(record.anchor.partId)) {
      // The component is defined but its geometry is not in this stage.
      return false;
    }
    this.select(id);
    return true;
  }

  /** Rebuilds per-stage state whenever the mounted stage changes. */
  private onStageChanged(stage: StageId) {
    this.stage = stage;
    // A stage swap replaces every Object3D, so material clones and explode
    // offsets from the previous stage refer to freed objects.
    this.highlight.dispose();
    this.explode.setRules(this.explodeRulesFor(stage));
    exploration.set({ stage, selected: null, hovered: null, explode: 0, hoveredTransition: null });
    this.viewer.select(null, null);
    this.setEnvironmentForStage(stage);
    this.refreshHotspots();
    // Routes are anchored to parts that no longer exist after a stage swap.
    this.signal.clear();
    const root = this.stages.rootObject;
    if (root) this.beams.attach(root);
    this.applyLive();
    if (stage === "lab") this.applyShield();
    this.viewer.scheduler.invalidate();
  }

  /**
   * Shows or hides the mu-metal shield round the cell. A real one hides
   * the cell completely, so the lab draws it only when asked.
   */
  setShield(on: boolean) {
    exploration.set({ shield: on });
    this.applyShield();
  }

  private applyShield() {
    const object = this.viewer.registry.object("magnetic-shield");
    if (!object) return;
    object.visible = exploration.get().shield;
    this.refreshHotspots();
    this.viewer.scheduler.invalidate();
  }

  /** Moves the camera to a named lab view without touching the selection. */
  flyToView(id: string, duration = 1.5): boolean {
    const view = LAB_VIEWS.find((entry) => entry.id === id);
    if (!view || this.stages.current !== "lab") return false;
    this.camera.flyTo(
      {
        position: new THREE.Vector3(...view.pose.position),
        target: new THREE.Vector3(...view.pose.target),
      },
      { duration },
    );
    return true;
  }

  /**
   * Flies to a named view of the lab, climbing out of a deeper stage first.
   */
  async goToView(id: string): Promise<boolean> {
    const view = LAB_VIEWS.find((entry) => entry.id === id);
    if (!view) return false;
    if (this.stages.current !== "lab") {
      const ok = await this.descendToStage("lab");
      if (!ok && this.stages.current !== "lab") return false;
    }
    this.clearSelection();
    this.camera.flyTo(
      {
        position: new THREE.Vector3(...view.pose.position),
        target: new THREE.Vector3(...view.pose.target),
      },
      { duration: 1.4 },
    );
    return true;
  }

  /**
   * Lights the beam of a transition hovered in the level diagram. In the atom
   * stage that is the transition's own arrow; elsewhere it is every beam of
   * the transition's laser, so the diagram and the scene always agree.
   */
  private lightTransition(id: string | null) {
    if (!id) {
      this.beams.light(null);
      return;
    }
    const all = SPECIES[sim.get().atom].transitions;
    const t = all.find((x) => x.id === id);
    if (!t) return;
    // Transitions that share endpoints (cooling, imaging and push-out) share one arrow.
    const same = all.filter((x) => x.from === t.from && x.to === t.to && x.fromSub === t.fromSub && x.toSub === t.toSub);
    if (this.stage === "atom") this.beams.lightIds(same.map((x) => `tr:${x.id}`), 1.7, 0.25);
    else this.beams.light([t.laser], 1.6, 0.2);
  }

  /** Tells the mounted stage's live view about the current settings. */
  applyLive() {
    const live = liveOf(this.stages?.rootObject);
    if (!live) return;
    const e = exploration.get();
    live.apply({
      state: sim.get(),
      derived: sim.derived(),
      arrayMode: e.arrayMode,
      loadPath: e.loadPath,
      cryo: e.cryoLayer,
      hoveredTransition: e.hoveredTransition,
    });
    // A live view may set the level of individual beams (the cooling stages, the SLM and AOD paths).
    const levels = live.beamLevels?.();
    if (levels && !this.beamsHeld) this.beams.levelsById(levels);
    this.viewer.scheduler.invalidate();
  }

  /** True while a sequence or a hover is holding the beams, so a live view does not override them. */
  private beamsHeld = false;

  /** Chooses how the tweezer array is made, and shows the path in the scene. */
  setArrayMode(mode: ArrayMode) {
    exploration.set({ arrayMode: mode });
    this.applyLive();
  }

  /** Shows or hides the 4 K cell variant, and tells the simulations about it. */
  setCryoLayer(on: boolean) {
    exploration.set({ cryoLayer: on });
    sim.set({ cryo: on });
    const object = this.viewer.registry.object("cryogenic-cell");
    if (object) object.visible = on;
    this.refreshHotspots();
    this.viewer.scheduler.invalidate();
  }

  /** Chooses the loading path drawn in the vacuum stage: the dispenser alone, a 2D MOT or a Zeeman slower. */
  setLoadPath(path: LoadPath) {
    exploration.set({ loadPath: path });
    sim.set({ loadPath: path });
    const two = this.viewer.registry.object("two-d-mot");
    if (two) two.visible = path === "2dmot";
    const slower = this.viewer.registry.object("zeeman-slower");
    if (slower) slower.visible = path === "zeeman";
    this.refreshHotspots();
    this.applyLive();
  }

  /** Changes the atom species and rebuilds the stage that draws it. */
  async setSpecies(id: AtomId) {
    sim.set({ atom: id });
    if (this.stage === "atom") await this.stages.rebuildCurrent();
  }

  private scheduleToken = 0;

  /**
   * Plays a compiled schedule on the 3D zoned machine: atoms move between
   * zones, the Rydberg beams light for gate pulses and the imaging light for
   * measurements, and the timeline highlights the running event. Durations are
   * compressed; the real schedule is in the composer. At the end, one measured
   * shot decides which atoms glow.
   */
  async playSchedule(events: ZonedEvent[], circuit: Circuit) {
    const token = (this.scheduleToken += 1);
    if (this.stage !== "zones") {
      const ok = await this.revealComponent("zoned-array");
      if (!ok) return;
    }
    const wait = (s: number) => new Promise<void>((r) => window.setTimeout(r, prefersReducedMotion() ? 120 : s * 1000));
    const live = liveOf(this.stages.rootObject) as unknown as Partial<ZonesView> | null;
    live?.setTimeline?.(events, -1);
    this.beamsHeld = false;
    sim.set({ atomP: [], active: null });
    for (let i = 0; i < events.length; i += 1) {
      if (token !== this.scheduleToken) return;
      const e = events[i]!;
      if (e.kind === "virtual-z") continue;
      live?.setTimeline?.(events, i);
      sim.set({ active: { kind: e.kind, qubits: e.qubits, ...(e.groups ? { groups: e.groups } : {}) } });
      await wait(e.kind === "cz" || e.kind === "ccz" ? 1.3 : e.kind === "measure" ? 1.2 : e.kind === "move-in" || e.kind === "move-out" ? 1.0 : e.kind === "init" ? 0.8 : 0.6);
      if (e.kind === "measure") {
        // One measured shot: an atom that read 0 stays in the image, one that read 1 was pushed out.
        const gates = circuit.gates.filter((g) => g.kind !== "measure");
        const p = probabilities(simulate({ qubits: circuit.qubits, gates }));
        let u = Math.random();
        let idx = p.length - 1;
        for (let k = 0; k < p.length; k += 1) {
          u -= p[k]!;
          if (u < 0) {
            idx = k;
            break;
          }
        }
        const next = sim.get().atomP.slice();
        for (const q of e.qubits) next[q] = ((idx >> q) & 1) === 1 ? 0 : 1;
        sim.set({ atomP: next });
      }
    }
    await wait(1.6);
    if (token !== this.scheduleToken) return;
    sim.set({ active: null });
    live?.setTimeline?.(events, -1);
    this.beams.light(null);
  }

  /**
   * Plays a rearrangement in the array scene: atoms are drawn at their loaded
   * sites, then move in batches to their targets. When the last batch lands the
   * final arrangement becomes the displayed occupancy.
   */
  async playRearrangement(r: { occupancy: number[]; final: number[]; target: number[]; moves: [number, number][]; batches: number[][]; planTimeS: number }) {
    if (this.stage !== "array") {
      const ok = await this.revealComponent("target-region");
      if (!ok) return false;
    }
    sim.set({ occupancy: r.occupancy, target: r.target, density: null });
    const live = liveOf(this.stages.rootObject) as unknown as Partial<ArrayView> | null;
    if (!live?.playMoves) return false;
    const per = r.batches.length > 0 ? r.planTimeS / r.batches.length : 0;
    const plan: PlayMoves = { from: r.moves.map((m) => m[0]), to: r.moves.map((m) => m[1]), batches: r.batches, realSeconds: r.batches.map(() => per) };
    await new Promise<void>((resolve) => {
      live.playMoves!(plan, () => {
        sim.set({ occupancy: r.final });
        resolve();
      });
    });
    return true;
  }

  /** How much slower than reality the current rearrangement is drawn. */
  get moveSlowdown(): number {
    const live = liveOf(this.stages?.rootObject) as unknown as Partial<ArrayView> | null;
    return live?.slowdown ?? 1;
  }

  /** The animated moves stop and the displayed occupancy returns to the loaded or set one. */
  stopRearrangement() {
    const live = liveOf(this.stages?.rootObject) as unknown as Partial<ArrayView> | null;
    live?.stopMoves?.();
  }

  /** Shows an animated route, resolved against the parts currently mounted. */
  showSignal(pathId: string | null): boolean {
    if (!pathId) {
      this.signal.clear();
      return false;
    }
    const spec = SIGNAL_PATHS[pathId];
    if (!spec) return false;
    return this.signal.show(spec);
  }

  /**
   * Frames the whole active route. A signal step is about the journey, so
   * framing the single component it names would hide most of what it is
   * describing.
   */
  frameSignal(duration = 1.4): boolean {
    const bounds = this.signal.bounds();
    if (!bounds) return false;
    this.camera.flyTo(this.camera.poseForSphere(bounds, 1.45), { duration });
    return true;
  }

  /** A floor and a horizon are room-scale cues; they are nonsense on an array. */
  private setEnvironmentForStage(stage: StageId) {
    const roomScale = stageNode(stage)?.scaleKind !== "micro";
    this.viewer.environment.setPreset(roomScale ? "room" : "micro");
    this.viewer.environment.setRoomVisible(!stageNode(stage)?.parent);
    // In a room a marker stands on top of its part and never fades for facing
    // away. The vacuum stage is the cell on its table, room-like in the same
    // way, as in the trapped-ion lab.
    this.viewer.hotspots.setRoomScale(roomScale || stage === "vacuum");
  }

  /** Lights the beams of these lasers in the current stage and dims the rest. */
  lightLasers(lasers: LaserId[] | null) {
    this.beamsHeld = lasers !== null;
    this.beams.light(lasers);
    if (lasers === null) this.applyLive();
  }

  private explodeRulesFor(stage: StageId): ExplodeRule[] {
    const rules: ExplodeRule[] = [];
    for (const id of graph.byStage.get(stage) ?? []) {
      const record = graph.byId.get(id);
      if (!record?.explode) continue;
      rules.push({
        partId: id,
        axis: record.explode.axis,
        distance: record.explode.distance,
        order: record.explode.order,
      });
    }
    return rules;
  }

  /**
   * Rebuilds the annotation set for the current context.
   *
   * Markers are contextual, not exhaustive. At rest the machine carries a
   * curated overview set; selecting a component adds its children, so detail
   * appears exactly when the user has asked for it and the establishing view
   * stays readable.
   */
  refreshHotspots() {
    const selected = exploration.get().selected;
    const selectedRecord = component(selected);
    const visible = new Set<ComponentId>();
    for (const id of graph.byStage.get(this.stage) ?? []) {
      if (graph.byId.get(id)?.overview) visible.add(id);
    }
    if (selectedRecord) {
      visible.add(selectedRecord.id);
      for (const child of selectedRecord.children) visible.add(child);
      // Siblings stay available so lateral movement does not require going up.
      const parent = component(selectedRecord.parent);
      for (const sibling of parent?.children ?? []) visible.add(sibling);
    }

    const specs: HotspotSpec[] = [];
    for (const id of visible) {
      const record = graph.byId.get(id);
      if (!record || record.selectable === false) continue;
      // Only annotate parts that actually exist in the built scene, so a
      // component defined ahead of its geometry does not leave a floating dot.
      if (record.anchor.kind === "object" && !this.viewer.registry.has(record.anchor.partId)) continue;
      // A layer that is switched off has no marker either.
      if (record.anchor.kind === "object" && !this.isShown(record.anchor.partId)) continue;

      specs.push({
        id: record.id,
        label: record.name,
        color: categoryColor(record.category),
        anchor:
          record.anchor.kind === "object"
            ? {
                kind: "object",
                partId: record.anchor.partId,
                offset: record.anchor.offset
                  ? new THREE.Vector3(...record.anchor.offset)
                  : undefined,
              }
            : { kind: "local", position: new THREE.Vector3(...record.anchor.position) },
      });
    }
    this.viewer.setHotspots(specs);
  }

  private isShown(partId: string): boolean {
    let node: THREE.Object3D | null = this.viewer.registry.object(partId) ?? null;
    while (node) {
      if (!node.visible) return false;
      node = node.parent;
    }
    return true;
  }

  // ------------------------------------------------------------- selection

  private handleHover(id: string | null) {
    const record = component(id);
    exploration.set({ hovered: record?.id ?? null });
    this.highlight.hover(record && !exploration.get().selected ? record.id : null);
  }

  /** An instanced part was clicked: which atom of the array it was. */
  private handleInstance(id: string, instance: number) {
    if (id === "trapped-atoms") sim.set({ selectedAtom: instance });
  }

  private handleSelect(id: string | null) {
    if (!id) {
      this.clearSelection();
      return;
    }
    const record = component(id);
    if (!record || record.selectable === false) {
      this.clearSelection();
      return;
    }
    this.select(record.id, { fly: true });
  }

  /**
   * The single entry point for selecting a component, whether the click came
   * from the canvas, the rail, a breadcrumb or a learning module's
   * "Show in machine".
   */
  select(id: ComponentId, options: { fly?: boolean; duration?: number } = {}) {
    const record = component(id);
    if (!record) return;

    // Selecting a variant layer is asking to see it.
    if (id === "cryogenic-cell" && !exploration.get().cryoLayer) this.setCryoLayer(true);
    if (id === "magnetic-shield" && !exploration.get().shield) this.setShield(true);
    if (id === "two-d-mot" && exploration.get().loadPath !== "2dmot") this.setLoadPath("2dmot");
    if (id === "zeeman-slower" && exploration.get().loadPath !== "zeeman") this.setLoadPath("zeeman");

    if (id !== "trapped-atoms" && sim.get().selectedAtom !== null) sim.set({ selectedAtom: null });
    exploration.set({ selected: id, hovered: null, compareOpen: false, glossary: null });
    this.highlight.setAccent(categoryColor(record.category));
    this.highlight.isolate([id], graph.byStage.get(this.stage) ?? []);
    this.viewer.select(id, "part");
    this.refreshHotspots();
    this.viewer.setCanvasLabel(describeContext());

    if (options.fly === false) return;

    if (record.camera) {
      this.camera.flyTo(
        {
          position: new THREE.Vector3(...record.camera.position),
          target: new THREE.Vector3(...record.camera.target),
          fov: record.camera.fov,
        },
        { duration: options.duration ?? 1.35 },
      );
    } else {
      // No authored pose: frame the part from where the user already is, so
      // the approach reads as moving closer rather than being repositioned.
      const framed = this.camera.focusPart(id, { duration: options.duration ?? 1.35 });
      if (!framed && record.anchor.kind === "local") {
        this.camera.flyTo(
          {
            position: this.viewer.camera.position.clone(),
            target: new THREE.Vector3(...record.anchor.position),
          },
          { duration: options.duration ?? 1.0 },
        );
      }
    }
  }

  clearSelection(options: { returnHome?: boolean } = {}) {
    if (sim.get().selectedAtom !== null) sim.set({ selectedAtom: null });
    exploration.set({ selected: null, hovered: null });
    this.highlight.isolate([], graph.byStage.get(this.stage) ?? []);
    this.viewer.select(null, null);
    this.refreshHotspots();
    this.viewer.setCanvasLabel(describeContext());
    if (options.returnHome) this.camera.reset();
  }

  /** Lights exactly these parts and fades the rest, without moving the camera. */
  isolateOnly(ids: ComponentId[]) {
    this.highlight.isolate(ids, graph.byStage.get(this.stage) ?? []);
  }

  setExplode(amount: number) {
    this.explode.setAmount(amount);
    exploration.set({ explode: amount });
    // Bounds move as parts travel, so a focus issued afterwards frames the
    // part where it now is rather than where it started.
    this.viewer.registry.invalidateBounds();
  }

  resetView() {
    this.clearSelection();
    this.setExplode(0);
    this.camera.reset({ duration: 1.2 });
  }

  setAutoRotate(enabled: boolean) {
    this.viewer.setAutoRotate(enabled);
    exploration.set({ autoRotate: enabled });
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.viewer.controls.removeEventListener("start", this.onUserGrab);
    for (const off of this.unsubscribers) off();
    this.unsubscribers = [];
    this.camera.dispose();
    this.signal.dispose();
    this.beams.dispose();
    this.explode.dispose();
    this.highlight.dispose();
    this.viewer.dispose();
  }
}
