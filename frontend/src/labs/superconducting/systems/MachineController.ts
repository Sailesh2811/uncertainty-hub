import { categoryColor } from "@lab-sc/data/categories";
import * as THREE from "three";
import { Viewer } from "@lab-sc/engine/Viewer";
import { CameraDirector } from "@lab-sc/engine/CameraDirector";
import { HighlightController } from "@lab-sc/engine/HighlightController";
import { ExplodeController, type ExplodeRule } from "@lab-sc/engine/ExplodeController";
import { StageManager, type StageModule } from "@lab-sc/engine/StageManager";
import { SignalRunner } from "@lab-sc/engine/SignalRunner";
import { CirculationRunner } from "@lab-sc/engine/CirculationRunner";
import { ParticleField } from "@lab-sc/engine/ParticleField";
import { CIRCULATION, FIELD_DEFAULTS, PHASE_FIELDS } from "@lab-sc/data/sequences/circulation";
import { fridge } from "./FridgeStore";
import { SIGNAL_PATHS } from "@lab-sc/data/sequences/paths";
import { STAGES, stageNode, stageRoute } from "@lab-sc/data/stages";
import type { HotspotSpec } from "@lab-sc/engine/HotspotLayer";
import { exploration } from "./ExplorationStore";
import { graph, component } from "./graph";
import { describeContext } from "./TutorContext";
import type { ComponentId, StageId } from "@lab-sc/data/schema";
import { MACHINE_VIEWS } from "@lab-sc/data/views";

/** The three stages inside the refrigerator's sealed helium circuit. */
const FRIDGE_STAGES = new Set<StageId>(["cryostat", "mixing-chamber", "still"]);

/**
 * One dynamic import per stage.
 *
 * Kept as an explicit switch rather than a computed path so the bundler can see
 * every chunk statically. The point of the split is that a visitor who never
 * opens the processor downloads none of the chip, transmon or junction — and
 * one who never opens the refrigerator downloads none of the helium circuit.
 */
async function loadStage(id: StageId): Promise<StageModule> {
  switch (id) {
    case "machine": {
      const m = await import("@lab-sc/geometry/builders/machine");
      return { build: m.buildMachine, home: m.MACHINE_HOME };
    }
    case "package": {
      const m = await import("@lab-sc/geometry/builders/qpuPackage");
      return { build: m.buildPackage, home: m.PACKAGE_HOME };
    }
    case "chip": {
      const m = await import("@lab-sc/geometry/builders/chip");
      return { build: m.buildChip, home: m.CHIP_HOME };
    }
    case "transmon": {
      const m = await import("@lab-sc/geometry/builders/transmon");
      return { build: m.buildTransmon, home: m.TRANSMON_HOME };
    }
    case "junction": {
      const m = await import("@lab-sc/geometry/builders/junction");
      return { build: m.buildJunction, home: m.JUNCTION_HOME };
    }
    case "cryostat": {
      const m = await import("@lab-sc/geometry/builders/coldCircuit");
      return { build: m.buildColdCircuit, home: m.COLD_CIRCUIT_HOME };
    }
    case "mixing-chamber": {
      const m = await import("@lab-sc/geometry/builders/mixingChamber");
      return { build: m.buildMixingChamber, home: m.MIXING_CHAMBER_HOME };
    }
    case "still": {
      const m = await import("@lab-sc/geometry/builders/still");
      return { build: m.buildStill, home: m.STILL_HOME };
    }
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
  readonly circulation: CirculationRunner;
  readonly phases: ParticleField;

  private stage: StageId = "machine";
  /** Eased 0..1 values the shield cans are drawn from. */
  private shieldState = { shown: 0, lowered: 0 };
  private disposed = false;
  private unsubscribeFridge: (() => void) | null = null;

  constructor(container: HTMLElement) {
    this.viewer = new Viewer(container, {
      onHover: (id) => this.handleHover(id),
      onSelect: (id) => this.handleSelect(id),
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
    this.circulation = new CirculationRunner(
      this.viewer.scene,
      this.viewer.registry,
      this.viewer.scheduler,
    );
    this.viewer.addAnimator(this.circulation);
    this.phases = new ParticleField(this.viewer.scene, this.viewer.scheduler);
    this.viewer.addAnimator(this.phases);
    // The refrigerator keeps running whether or not anyone is looking at it,
    // so the subscription outlives any single stage.
    this.unsubscribeFridge = fridge.subscribe(() => this.applyFridgeState());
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
      (window as unknown as Record<string, unknown>).__renderInfo = () => ({
        geometries: this.viewer.renderer.info.memory.geometries,
        textures: this.viewer.renderer.info.memory.textures,
        programs: this.viewer.renderer.info.programs?.length ?? 0,
        calls: this.viewer.renderer.info.render.calls,
        stage: this.stages.current,
      });
      (window as unknown as Record<string, unknown>).__controller = this;
    }
  }

  private onUserGrab = () => {
    if (this.camera.isMoving) this.camera.cancel();
  };

  /**
   * Registers every scale-ladder stage and mounts the outermost one.
   *
   * Only the machine is built now. Deeper stages carry their builder but are
   * not invoked until the user actually descends, so nothing below the
   * refrigerator costs anything at load.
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

    await this.stages.mountRoot("machine");
    this.viewer.environment.addFloor(-3.15, 120);
    // The room is measured from the equipment, so it fits whatever the stage
    // builds; see shared/roomShell.ts.
    const equipment = this.stages.mountedRoot;
    if (equipment) {
      this.viewer.environment.addRoom({
        bounds: new THREE.Box3().setFromObject(equipment),
        floorY: -3.15,
        metresPerUnit: stageNode("machine")?.metresPerUnit ?? 0.4,
        dressing: "cryogenic",
      });
    }
  }

  /**
   * Descends into a component's stage.
   *
   * If the target is more than one rung down, every intermediate stage is
   * played in turn rather than skipped — a jump from the machine straight to
   * the junction would discard exactly the containment the descent exists to
   * teach.
   */
  async descendInto(id: ComponentId): Promise<boolean> {
    const record = component(id);
    if (!record?.descendsTo) return false;
    const path = this.stages.pathTo(record.descendsTo);
    let moved = false;
    for (const stage of path) {
      const ok = await this.stages.descend(stage);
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
   * The ladder offers the rungs below you as buttons, and on the machine that
   * is two different journeys — so this has to be able to climb out of one
   * branch and down the other, not merely step down a list.
   */
  async descendToStage(id: StageId): Promise<boolean> {
    const route = stageRoute(this.stages.current ?? "machine", id);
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
   * breadcrumb update: a module about the Josephson junction has to actually
   * take the reader four stages down, playing every transition, and only then
   * frame the part. Selecting without arriving would leave the panel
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
    exploration.set({ stage, selected: null, hovered: null, explode: 0 });
    this.viewer.select(null, null);
    this.refreshHotspots();
    this.setEnvironmentForStage(stage);
    // Routes are anchored to parts that no longer exist after a stage swap.
    this.signal.clear();
    this.circulation.clear();
    this.phases.clear();
    this.raiseAmbientAnimation(stage);
    // A rebuilt machine stage arrives with its cans hidden; put back what the
    // reader had chosen, at once rather than animated.
    this.shieldState.lowered = 0;
    this.applyShields();
    this.viewer.scheduler.invalidate();
  }

  /**
   * Starts whatever this stage is meant to be showing happening.
   *
   * Raised on stage entry rather than on selection. The junction's tunnelling
   * animation is raised when its part is selected, which is right there — it
   * illustrates one component's explanation. These are different: the helium
   * circulating and the phase boundary holding its level are properties of the
   * stage itself, true whether or not anything is selected, and making them
   * wait for a click would suggest the machine stops when you are not looking.
   */
  private raiseAmbientAnimation(stage: StageId) {
    if (stage === "cryostat") {
      const circuit = CIRCULATION.coldCircuit;
      if (circuit) this.circulation.show(circuit);
    }
    const field = PHASE_FIELDS[stage];
    if (field) this.phases.build(field);
    if (FRIDGE_STAGES.has(stage)) this.applyFridgeState();
  }

  /**
   * Pushes the modelled state into the 3D layer.
   *
   * Only the mixing chamber has a live interface, and it is the phase boundary
   * itself: it moves with the modelled state and dissolves outright when the
   * mixture stops separating. The still's liquid surface is an ordinary one and
   * is authored in its geometry.
   */
  private applyFridgeState() {
    const state = fridge.get().derived;
    this.circulation.setRate(state.circulationMolPerS);
    this.phases.setState({
      interfaceFraction: state.boundaryFraction || (FIELD_DEFAULTS["mixing-chamber"] ?? 0.55),
      separated: state.separated,
      activity: state.circulationMolPerS / 1e-4,
    });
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

  /** A floor and a horizon are room-scale cues; they are nonsense on a chip. */
  private setEnvironmentForStage(stage: StageId) {
    const roomScale = stageNode(stage)?.scaleKind !== "micro";
    this.viewer.environment.setPreset(roomScale ? "room" : "micro");
    this.viewer.environment.setRoomVisible(!stageNode(stage)?.parent);
    // Inside the helium circuit the ambient fill shifts off the cryogenic blue
    // toward the fluid's own colour, so the liquids are not competing with the
    // lighting for the same hue.
    const glow = FRIDGE_STAGES.has(stage) ? "#3f8fb8" : roomScale ? "#5aa8f0" : "#9d8cf5";
    this.viewer.environment.setColdGlow(glow, roomScale ? 0.9 : 1.6);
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

    exploration.set({ selected: id, hovered: null });
    this.highlight.setAccent(categoryColor(record.category));
    this.highlight.isolate([id], graph.byStage.get(this.stage) ?? []);
    this.viewer.select(id, "part");
    this.refreshHotspots();
    this.viewer.setCanvasLabel(describeContext());

    // The junction stage exists to show one thing happening. Raising the
    // tunnelling animation on selection means the picture and the text agree
    // without the user having to find a control.
    if (this.stage === "junction") this.showSignal("junction-tunnelling");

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
    this.tweenShields({ lowered: amount });
    // Bounds move as parts travel, so a focus issued afterwards frames the
    // part where it now is rather than where it started.
    this.viewer.registry.invalidateBounds();
  }

  /**
   * Shows or hides the outer vacuum can and the radiation shields.
   *
   * With them shown, the machine looks the way it does when it is running:
   * a closed can with nothing inside visible. The strip-down control then
   * lowers them off, outermost first, which is how a real refrigerator is
   * opened. They pass clicks through, so the parts inside stay selectable.
   */
  setShields(shown: boolean) {
    exploration.set({ shields: shown });
    this.tweenShields({ shown: shown ? 1 : 0 });
  }

  private tweenShields(target: Partial<{ shown: number; lowered: number }>) {
    this.viewer.scheduler.tween(this.shieldState, {
      ...target,
      duration: 0.8,
      ease: "power2.inOut",
      onUpdate: () => this.applyShields(),
      onComplete: () => this.applyShields(),
    });
  }

  private applyShields() {
    const set = this.viewer.scene.getObjectByName("shield-set");
    if (!set) return;
    const { shown, lowered } = this.shieldState;
    // Stripping down takes the cans off: they drop and fade as they go.
    const remaining = 1 - THREE.MathUtils.smoothstep(lowered, 0.05, 0.75);
    set.visible = shown * remaining > 0.01;
    set.children.forEach((can, index) => {
      const order = index / Math.max(1, set.children.length - 1);
      // Outermost first: each can starts its descent a little after the last.
      const local = THREE.MathUtils.clamp(lowered * 1.6 - order * 0.5, 0, 1);
      can.position.y = (can.userData.restY as number) - (can.userData.drop as number) * local;
      const mesh = can as THREE.Mesh;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = (mat.userData.baseOpacity as number) * shown * (1 - local);
      can.visible = mat.opacity > 0.005;
      for (const child of can.children) {
        const line = child as THREE.LineSegments;
        const lineMat = line.material as THREE.Material & { opacity: number };
        if (child.name === "outline") lineMat.opacity = 0.22 * shown * (1 - local);
      }
    });
    this.viewer.scheduler.invalidate();
  }

  /**
   * Flies to a named viewpoint, climbing back to the machine stage first if
   * the reader is somewhere down the scale ladder.
   */
  async goToView(id: string): Promise<boolean> {
    const view = MACHINE_VIEWS.find((entry) => entry.id === id);
    if (!view) return false;
    if (this.stages.current !== "machine") {
      const ok = await this.descendToStage("machine");
      if (!ok && this.stages.current !== "machine") return false;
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
    this.unsubscribeFridge?.();
    this.unsubscribeFridge = null;
    this.camera.dispose();
    this.signal.dispose();
    this.circulation.dispose();
    this.phases.dispose();
    this.explode.dispose();
    this.highlight.dispose();
    this.viewer.dispose();
  }
}
