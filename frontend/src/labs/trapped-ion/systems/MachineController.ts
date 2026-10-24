import * as THREE from "three";
import { Viewer } from "@lab-ti/engine/Viewer";
import { CameraDirector } from "@lab-ti/engine/CameraDirector";
import { HighlightController } from "@lab-ti/engine/HighlightController";
import { ExplodeController, type ExplodeRule } from "@lab-ti/engine/ExplodeController";
import { StageManager, type StageModule } from "@lab-ti/engine/StageManager";
import { SignalRunner } from "@lab-ti/engine/SignalRunner";
import { BeamLayer } from "@lab-ti/engine/BeamLayer";
import { SIGNAL_PATHS } from "@lab-ti/data/sequences/paths";
import { STAGES, stageNode, stageRoute } from "@lab-ti/data/stages";
import { categoryColor } from "@lab-ti/data/categories";
import type { LaserId } from "@lab-ti/data/lasers";
import type { HotspotSpec } from "@lab-ti/engine/HotspotLayer";
import { exploration, type TrapForm } from "./ExplorationStore";
import { sim } from "./SimulationStore";
import { liveOf } from "@lab-ti/engine/LiveView";
import { simulate, probabilities, type ScheduleEvent, type State } from "@lab-ti/physics/circuit";
import { prefersReducedMotion } from "./motion";
import { FLOOR_Y } from "@lab-ti/geometry/specs/lab.spec";
import { LAB_VIEWS } from "@lab-ti/data/views";
import { SPECIES, type SpeciesId } from "@lab-ti/data/species";
import { graph, component } from "./graph";
import { describeContext } from "./TutorContext";
import type { ComponentId, StageId } from "@lab-ti/data/schema";

/**
 * One dynamic import per stage.
 *
 * Kept as an explicit switch rather than a computed path so the bundler can see
 * every chunk statically. The point of the split is that a visitor who never
 * descends past the lab downloads none of the trap, the chain or the atom.
 */
async function loadStage(id: StageId): Promise<StageModule> {
  switch (id) {
    case "lab": {
      const m = await import("@lab-ti/geometry/builders/lab");
      return { build: m.buildLab, home: m.LAB_HOME };
    }
    case "vacuum": {
      const m = await import("@lab-ti/geometry/builders/vacuum");
      return { build: () => m.buildVacuum({ cryoLayer: exploration.get().cryoLayer }), home: m.VACUUM_HOME };
    }
    case "trap": {
      const m = await import("@lab-ti/geometry/builders/trap");
      return { build: m.buildTrap, home: m.TRAP_HOME };
    }
    case "atom": {
      const m = await import("@lab-ti/geometry/builders/atom");
      return { build: m.buildAtom, home: m.ATOM_HOME };
    }
    case "chain": {
      const m = await import("@lab-ti/geometry/builders/chain");
      return { build: m.buildChain, home: m.CHAIN_HOME };
    }
    case "qccd": {
      const m = await import("@lab-ti/geometry/builders/qccd");
      return { build: m.buildQccd, home: m.QCCD_HOME };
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
   * The first hop grows out of the component the user chose (ion 3, not always
   * ion 1).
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
   * breadcrumb update: a module about a single ion has to actually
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
   * Shows or hides the mu-metal shield round the chamber. A real one hides
   * the chamber completely, so the lab draws it only when asked.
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
    const all = SPECIES[sim.get().species].transitions;
    const t = all.find((x) => x.id === id);
    if (!t) return;
    // Transitions that share endpoints and light (detection and cooling) share one arrow.
    const same = all.filter((x) => x.from === t.from && x.to === t.to && x.fromSub === t.fromSub && x.toSub === t.toSub && x.laser === t.laser);
    if (this.stage === "atom") this.beams.lightIds(same.map((x) => `tr:${x.id}`), 1.7, 0.25);
    else this.beams.light([t.laser], 1.6, 0.2);
  }

  /** Chain length the chain stage's home pose was last fitted to. */
  private framedChain = -1;

  /** Tells the mounted stage's live view about the current settings. */
  applyLive() {
    const live = liveOf(this.stages?.rootObject);
    if (!live) return;
    this.refitChain();
    live.apply({
      state: sim.get(),
      derived: sim.derived(),
      form: sim.form(),
      hoveredTransition: exploration.get().hoveredTransition,
    });
    this.viewer.scheduler.invalidate();
  }

  /**
   * The chain stage's home pose depends on how long the chain is, so it is
   * fitted again whenever the ion count changes there (a slider, or a deep
   * link whose ?n= lands after the stage mounted). The camera follows only
   * when nothing else owns it: no selection, no sequence, no move in flight.
   */
  private refitChain() {
    if (this.stage !== "chain") {
      this.framedChain = -1;
      return;
    }
    const n = sim.derived().chain.n;
    if (n === this.framedChain) return;
    const first = this.framedChain === -1;
    this.framedChain = n;
    if (first) return; // the stage mounted with this chain and its home already fits it
    void import("@lab-ti/geometry/builders/chain").then(({ CHAIN_HOME }) => {
      if (this.stage !== "chain") return;
      const home = CHAIN_HOME();
      this.camera.setHome(home);
      const e = exploration.get();
      if (!e.selected && !e.sequenceId && !e.transitioning) this.camera.reset({ duration: 0.8 });
    });
  }

  /** Switches the trap between a four-rod trap and a surface chip. */
  async setTrapForm(form: TrapForm) {
    exploration.set({ trapForm: form });
    sim.setForm(form);
    if (this.stage === "trap") await this.stages.rebuildCurrent();
  }

  /** Changes the ion species and rebuilds whichever stage depends on it. */
  async setSpecies(id: SpeciesId) {
    sim.set({ species: id });
    if (this.stage === "chain" || this.stage === "atom" || this.stage === "qccd") await this.stages.rebuildCurrent();
  }

  private scheduleToken = 0;

  /**
   * Plays a compiled schedule on the 3D chain: the beams light on the ions
   * each event addresses, and the ions' brightness follows the state of the
   * circuit as it runs. Durations are compressed; the real schedule is in the
   * composer. At the end, one measured shot decides which ions glow.
   */
  async playSchedule(events: ScheduleEvent[], qubits: number) {
    const token = (this.scheduleToken += 1);
    if (this.stage !== "chain") {
      const ok = await this.revealComponent("ion-chain");
      if (!ok) return;
    }
    const wait = (s: number) => new Promise<void>((r) => window.setTimeout(r, prefersReducedMotion() ? 120 : s * 1000));
    const bright = SPECIES[sim.get().species].qubit.bright;
    const marginals = (st: State) => {
      const p = probabilities(st);
      return Array.from({ length: qubits }, (_, q) => {
        let one = 0;
        for (let i = 0; i < p.length; i += 1) if ((i >> q) & 1) one += p[i]!;
        return bright === "one" ? one : 1 - one;
      });
    };
    const state: State = simulate({ qubits, gates: [] });
    sim.set({ ionP: marginals(state), active: null });
    for (const e of events) {
      if (token !== this.scheduleToken) return;
      if (e.kind === "virtual-z") {
        if (e.native) simulate({ qubits, gates: [e.native] }, state);
        continue;
      }
      sim.set({ active: { kind: e.kind, qubits: e.qubits } });
      if (e.kind === "ms") this.beams.lightIds(["raman-a", "raman-b"], 1.6, 0.25);
      else if (e.kind === "pulse") this.beams.lightIds(["address"], 1.6, 0.25);
      else if (e.kind === "init" || e.kind === "detect") this.beams.lightIds(["cooling"], 1.6, 0.25);
      else this.beams.light(null);
      await wait(e.kind === "ms" ? 1.3 : e.kind === "detect" ? 1.2 : e.kind === "init" ? 0.9 : e.kind === "shuttle" ? 1.0 : 0.6);
      if (e.native) simulate({ qubits, gates: [e.native] }, state);
      if (e.kind === "detect") {
        // One measured shot: each ion is bright or dark.
        const p = probabilities(state);
        let u = Math.random();
        let idx = p.length - 1;
        for (let i = 0; i < p.length; i += 1) {
          u -= p[i]!;
          if (u < 0) {
            idx = i;
            break;
          }
        }
        sim.set({ ionP: Array.from({ length: qubits }, (_, q) => (((idx >> q) & 1) === 1 ? (bright === "one" ? 1 : 0) : bright === "one" ? 0 : 1)) });
      } else {
        sim.set({ ionP: marginals(state) });
      }
    }
    await wait(1.6);
    if (token !== this.scheduleToken) return;
    sim.set({ active: null });
    this.beams.light(null);
  }

  /** Shows or hides the optional cryogenic-variant layer in the vacuum stage. */
  setCryoLayer(on: boolean) {
    exploration.set({ cryoLayer: on });
    const object = this.viewer.registry.object("cold-head-variant");
    if (object) object.visible = on;
    this.refreshHotspots();
    this.viewer.scheduler.invalidate();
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

  /** A floor and a horizon are room-scale cues; they are nonsense on a trap. */
  private setEnvironmentForStage(stage: StageId) {
    const roomScale = stageNode(stage)?.scaleKind !== "micro";
    this.viewer.environment.setPreset(roomScale ? "room" : "micro");
    this.viewer.environment.setRoomVisible(!stageNode(stage)?.parent);
    // The chamber section is an object you walk round, like the lab: markers
    // stand on their parts there too.
    this.viewer.hotspots.setRoomScale(roomScale || stage === "vacuum");
  }

  /** Lights the beams of these lasers in the current stage and dims the rest. */
  lightLasers(lasers: LaserId[] | null) {
    this.beams.light(lasers);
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

    // Selecting a layer that is hidden is asking to see it.
    if (id === "cold-head-variant" && !exploration.get().cryoLayer) this.setCryoLayer(true);
    if (id === "magnetic-shield" && !exploration.get().shield) this.setShield(true);
    // The bakeout jacket is on the chamber only for the bake: shown while selected.
    this.showWhileSelected(id);

    const ionMatch = /^ion-(\d+)$/.exec(id);
    sim.set({ selectedIon: ionMatch ? Number(ionMatch[1]) : null });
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

  private showWhileSelected(id: ComponentId | null) {
    const jacket = this.viewer.registry.object("bakeout-jacket");
    if (jacket) jacket.visible = id === "bakeout-jacket";
  }

  clearSelection(options: { returnHome?: boolean } = {}) {
    this.showWhileSelected(null);
    if (sim.get().selectedIon !== null) sim.set({ selectedIon: null });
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
