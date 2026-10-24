import * as THREE from "three";
import type { StageId } from "@lab-na/data/schema";
import type { RenderScheduler } from "./RenderScheduler";
import type { PartRegistry } from "./PartRegistry";
import type { CameraDirector } from "./CameraDirector";
import { destroyObject } from "./dispose";
import { prefersReducedMotion } from "@lab-na/systems/motion";

export type StageModule = {
  build: () => THREE.Object3D;
  home: () => { position: THREE.Vector3; target: THREE.Vector3 };
};

export type StageDefinition = {
  id: StageId;
  /**
   * Imported the first time the user descends this far. The whole point is
   * that a visitor who never descends past the lab never downloads the trap,
   * the chain or the atom.
   */
  load: () => Promise<StageModule>;
  /** The stage this one sits inside. Descent may only move one rung. */
  parent?: StageId;
  /** Part id in the PARENT stage that this stage grows out of. */
  proxyPartId?: string;
  /** Metres represented by one scene unit, for the honest scale readout. */
  metresPerUnit: number;
  subjectSize: string;
};

type Mounted = { id: StageId; root: THREE.Object3D };

/**
 * Descent and ascent across the scale ladder.
 *
 * The problem: the lab is about 3 m across and an ion's electron cloud is
 * about 1 nm. That is a span of roughly 10⁹, and a single scene cannot hold
 * it: float32 depth precision fails long before, and camera controls become
 * unusable at both ends at once. The easy way out, where the model simply
 * vanishes and a different one appears, is not acceptable either.
 *
 * The solution is the technique used for scale-journey films: each stage lives
 * in its own normalised space, and the boundary between them is hidden by a
 * MATCH CUT. The child exists in the parent as a small proxy: the trap is a
 * block at the centre of the chamber, an ion is a bright point in the crystal.
 * To descend:
 *
 *   1. the camera dollies at the proxy until it fills the frame;
 *   2. at that moment the child stage is mounted, scaled and positioned so its
 *      silhouette lands exactly where the proxy's was;
 *   3. the two crossfade, and the camera keeps travelling through.
 *
 * Because the child arrives already matching the proxy's screen footprint,
 * there is no frame where the picture jumps. The magnification is reported
 * truthfully in the UI rather than being implied by the geometry.
 *
 * Ascent reverses it, and the abandoned stage is disposed — geometry,
 * materials and textures — so descending repeatedly does not accumulate.
 */
export class StageManager {
  private definitions = new Map<StageId, StageDefinition>();
  private mounted: Mounted | null = null;
  private stack: StageId[] = [];
  private busy = false;

  constructor(
    private scene: THREE.Scene,
    private registry: PartRegistry,
    private scheduler: RenderScheduler,
    private camera: CameraDirector,
    private perspective: THREE.PerspectiveCamera,
    private hooks: {
      onStageChange: (stage: StageId) => void;
      onTransition: (active: boolean) => void;
    },
  ) {}

  private modules = new Map<StageId, StageModule>();

  register(definition: StageDefinition) {
    this.definitions.set(definition.id, definition);
  }

  /** Loads and caches a stage's builder module. */
  private async load(id: StageId): Promise<StageModule | null> {
    const cached = this.modules.get(id);
    if (cached) return cached;
    const definition = this.definitions.get(id);
    if (!definition) return null;
    const loaded = await definition.load();
    this.modules.set(id, loaded);
    return loaded;
  }

  /**
   * The chain of stages between the current one and `target`, so a jump from
   * the machine straight to the junction still plays every match cut instead
   * of skipping four levels of context.
   */
  pathTo(target: StageId): StageId[] {
    const chain: StageId[] = [];
    let cursor: StageId | undefined = target;
    const guard = new Set<StageId>();
    while (cursor && !guard.has(cursor)) {
      guard.add(cursor);
      chain.unshift(cursor);
      if (cursor === this.current) return chain.slice(1);
      cursor = this.definitions.get(cursor)?.parent;
    }
    return chain.slice(1);
  }

  get current(): StageId | null {
    return this.mounted?.id ?? null;
  }

  /** The root object of the mounted stage, for layers that attach to it. */
  get rootObject(): THREE.Object3D | null {
    return this.mounted?.root ?? null;
  }

  get path(): StageId[] {
    return [...this.stack];
  }

  get isBusy() {
    return this.busy;
  }

  /** Cumulative magnification relative to the lab stage. */
  magnification(stage: StageId = this.current ?? "lab"): number {
    const base = this.definitions.get("lab")?.metresPerUnit ?? 0.4;
    const here = this.definitions.get(stage)?.metresPerUnit ?? base;
    return base / here;
  }

  /** Mounts the first stage with no transition. */
  /** The mounted stage's root object, for measuring it (the room shell). */
  get mountedRoot(): THREE.Object3D | null {
    return this.mounted?.root ?? null;
  }

  async mountRoot(id: StageId) {
    const definition = this.definitions.get(id);
    if (!definition) throw new Error(`[stage] "${id}" is not registered`);
    const module = await this.load(id);
    if (!module) throw new Error(`[stage] "${id}" failed to load`);
    const root = module.build();
    this.scene.add(root);
    this.registry.index(root);
    this.mounted = { id, root };
    this.stack = [id];
    const home = module.home();
    this.perspective.position.copy(home.position);
    this.camera.setHome(home);
    // Apply the whole pose, not just the position: the orbit target would
    // otherwise stay at the origin until the first reset.
    this.camera.flyTo({ position: home.position.clone(), target: home.target.clone() }, { duration: 0 });
    this.hooks.onStageChange(id);
    this.scheduler.invalidate();
  }

  /**
   * Descends into `id`, growing it out of `proxyPartId` in the current stage.
   */
  async descend(id: StageId, options: { proxyPartId?: string } = {}): Promise<boolean> {
    const definition = this.definitions.get(id);
    if (!definition || this.busy || !this.mounted) return false;
    if (this.mounted.id === id) return false;
    if (definition.parent && definition.parent !== this.mounted.id) {
      // Descending two rungs at once would skip a match cut and lose the
      // containment the user is here to understand.
      console.warn(`[stage] cannot descend from "${this.mounted.id}" straight to "${id}"`);
      return false;
    }

    const module = await this.load(id);
    if (!module) return false;

    this.busy = true;
    this.hooks.onTransition(true);
    try {
      return await this.runDescent(definition, module, options.proxyPartId);
    } finally {
      // Released here, always. A stage's own code runs inside this window —
      // geometry builders, and the controller's onStageChange hook — and if
      // any of it throws, leaving `busy` set would not merely fail this
      // descent: it would disable every descent and every ascent for the rest
      // of the session, with a scale ladder that is greyed out and no error on
      // screen to explain why.
      this.busy = false;
      this.hooks.onTransition(false);
    }
  }

  private async runDescent(
    definition: StageDefinition,
    module: StageModule,
    proxyOverride?: string,
  ): Promise<boolean> {
    const id = definition.id;
    if (!this.mounted) return false;

    // A descent can grow out of the specific part the user chose (ion 3, not
    // always ion 1); otherwise it grows out of the stage's default proxy.
    const overridden = proxyOverride ? this.registry.object(proxyOverride) : undefined;
    const proxy =
      overridden ?? (definition.proxyPartId ? this.registry.object(definition.proxyPartId) : undefined);
    const proxyWorld = new THREE.Vector3();
    let proxyRadius = 0.25;
    if (proxy) {
      const box = new THREE.Box3().setFromObject(proxy);
      box.getCenter(proxyWorld);
      proxyRadius = Math.max(box.getBoundingSphere(new THREE.Sphere()).radius, 0.02);
    }

    const outgoing = this.mounted;
    const instant = prefersReducedMotion();

    // 1. Push in on the proxy until it fills the frame.
    if (!instant && proxy) {
      await this.flyAndWait(proxyWorld, proxyRadius * 2.2, 1.05, "power2.in");
    }

    // 2. Mount the child, scaled so its silhouette matches the proxy's.
    const root = module.build();
    const childBox = new THREE.Box3().setFromObject(root);
    const childRadius = Math.max(childBox.getBoundingSphere(new THREE.Sphere()).radius, 1e-4);
    const matchScale = proxyRadius / childRadius;

    root.scale.setScalar(matchScale);
    root.position.copy(proxyWorld);
    this.scene.add(root);

    // 3. Crossfade the parent out while the child grows to its own scale, and
    //    let the camera continue through — one continuous move, not a cut.
    const home = module.home();
    if (instant) {
      root.scale.setScalar(1);
      root.position.set(0, 0, 0);
      this.finishDescend(outgoing, root, id, home);
      this.perspective.position.copy(home.position);
      this.camera.setHome(home);
      // The whole pose, as on first mount: the target too, not just the position.
      this.camera.flyTo({ position: home.position.clone(), target: home.target.clone() }, { duration: 0 });
      return true;
    }

    await new Promise<void>((resolve) => {
      const state = { t: 0 };
      const startScale = matchScale;
      const startPos = proxyWorld.clone();

      this.fadeOut(outgoing.root, 0.75);
      this.scheduler.tween(state, {
        t: 1,
        duration: 1.15,
        ease: "power2.inOut",
        onUpdate: () => {
          const eased = state.t;
          const scale = THREE.MathUtils.lerp(startScale, 1, eased);
          root.scale.setScalar(scale);
          root.position.lerpVectors(startPos, ZERO, eased);
        },
        onComplete: () => resolve(),
      });

      this.camera.flyTo(
        { position: home.position.clone(), target: home.target.clone() },
        { duration: 1.15, ease: "power2.inOut" },
      );
    });

    this.finishDescend(outgoing, root, id, home);
    return true;
  }

  private finishDescend(
    outgoing: Mounted,
    root: THREE.Object3D,
    id: StageId,
    home: { position: THREE.Vector3; target: THREE.Vector3 },
  ) {
    this.releaseStage(outgoing);
    root.scale.setScalar(1);
    root.position.set(0, 0, 0);
    this.registry.index(root);
    this.mounted = { id, root };
    this.stack = [...this.stack, id];
    this.camera.setHome(home);
    this.hooks.onStageChange(id);
    this.scheduler.invalidate();
  }

  /**
   * Rebuilds the mounted stage in place, with the same id. Used when a setting
   * changes what a stage is made of (the trap form, the species) rather than
   * how it behaves. The camera stays where it is.
   */
  async rebuildCurrent(): Promise<boolean> {
    if (!this.mounted || this.busy) return false;
    const { id } = this.mounted;
    const module = await this.load(id);
    if (!module) return false;
    this.busy = true;
    try {
      const outgoing = this.mounted;
      const root = module.build();
      this.releaseStage(outgoing);
      this.scene.add(root);
      this.registry.index(root);
      this.mounted = { id, root };
      this.hooks.onStageChange(id);
      this.scheduler.invalidate();
      return true;
    } finally {
      this.busy = false;
    }
  }

  /** Returns to the enclosing stage, reversing the match cut. */
  async ascend(): Promise<boolean> {
    if (this.busy || this.stack.length < 2) return false;
    const parentId = this.stack[this.stack.length - 2]!;
    const module = await this.load(parentId);
    if (!module || !this.mounted) return false;

    this.busy = true;
    this.hooks.onTransition(true);
    try {
      return await this.runAscent(parentId, module);
    } finally {
      this.busy = false;
      this.hooks.onTransition(false);
    }
  }

  private async runAscent(parentId: StageId, module: StageModule): Promise<boolean> {
    if (!this.mounted) return false;
    const outgoing = this.mounted;
    const instant = prefersReducedMotion();

    const root = module.build();
    this.scene.add(root);
    // Indexed now because the descent proxy lives in the parent and the
    // shrink-back animation needs to find it. Re-indexed after the outgoing
    // stage is released, since releasing clears the registry.
    this.registry.index(root);

    // The child shrinks back toward the proxy it came from.
    const childDefinition = this.definitions.get(outgoing.id);
    const proxy = childDefinition?.proxyPartId
      ? this.registry.object(childDefinition.proxyPartId)
      : undefined;

    const home = module.home();
    if (!instant && proxy) {
      const box = new THREE.Box3().setFromObject(proxy);
      const centre = box.getCenter(new THREE.Vector3());
      const radius = Math.max(box.getBoundingSphere(new THREE.Sphere()).radius, 0.02);
      const outBox = new THREE.Box3().setFromObject(outgoing.root);
      const outRadius = Math.max(outBox.getBoundingSphere(new THREE.Sphere()).radius, 1e-4);

      // Start the camera tight on the proxy, then pull out to the parent's
      // establishing view — the mirror image of the descent.
      const direction = this.perspective.position.clone().sub(centre).normalize();
      this.perspective.position.copy(centre).addScaledVector(direction, radius * 2.2);
      this.perspective.lookAt(centre);

      await new Promise<void>((resolve) => {
        const state = { t: 0 };
        this.fadeOut(outgoing.root, 0.55);
        this.scheduler.tween(state, {
          t: 1,
          duration: 1.0,
          ease: "power2.inOut",
          onUpdate: () => {
            const scale = THREE.MathUtils.lerp(1, (radius / outRadius) * 0.9, state.t);
            outgoing.root.scale.setScalar(scale);
            outgoing.root.position.lerpVectors(ZERO, centre, state.t);
          },
          onComplete: () => resolve(),
        });
        this.camera.flyTo(
          { position: home.position.clone(), target: home.target.clone() },
          { duration: 1.0, ease: "power2.out" },
        );
      });
    } else {
      this.perspective.position.copy(home.position);
    }

    this.releaseStage(outgoing);
    this.registry.index(root);
    this.mounted = { id: parentId, root };
    this.stack = this.stack.slice(0, -1);
    this.camera.setHome(home);
    this.hooks.onStageChange(parentId);
    this.scheduler.invalidate();
    return true;
  }

  private flyAndWait(point: THREE.Vector3, distance: number, duration: number, ease: string) {
    return new Promise<void>((resolve) => {
      this.camera.dollyTowards(point, distance, { duration, ease, onComplete: resolve });
    });
  }

  /**
   * Fades a whole stage out on its way off screen.
   *
   * Materials are cloned first. This is not defensive tidiness — the stage's
   * meshes mostly reference the SHARED material cache, and fading those in
   * place leaves every future stage that uses the same surface stuck at zero
   * opacity. It presents as geometry that silently stops rendering several
   * descents later, which is a genuinely difficult bug to read backwards from
   * the symptom. The clones are freed with the stage.
   */
  private fadeOut(root: THREE.Object3D, duration: number) {
    const materials: THREE.Material[] = [];
    root.traverse((child) => {
      const mesh = child as THREE.Mesh;
      const value = mesh.material;
      if (!value) return;
      if (Array.isArray(value)) {
        const clones = value.map((entry) => entry.clone());
        mesh.material = clones;
        materials.push(...clones);
      } else {
        const clone = value.clone();
        mesh.material = clone;
        materials.push(clone);
      }
    });
    const state = { value: 1 };
    for (const item of materials) {
      item.transparent = true;
      item.depthWrite = false;
      // Clones must not inherit the shared flag, or teardown will skip them.
      item.userData = { ...item.userData, shared: false };
    }
    this.scheduler.tween(state, {
      value: 0,
      duration,
      ease: "power1.in",
      onUpdate: () => {
        for (const item of materials) item.opacity = state.value;
      },
    });
  }

  /** Removes a stage from the scene and releases its GPU resources. */
  private releaseStage(stage: Mounted) {
    // Materials here are per-stage clones and procedural geometry; the shared
    // material cache is untouched, which is why disposal is safe to do eagerly.
    (stage.root.userData.live as { dispose?: () => void } | undefined)?.dispose?.();
    destroyObject(stage.root);
    this.registry.clear();
  }

  dispose() {
    if (this.mounted) this.releaseStage(this.mounted);
    this.mounted = null;
    this.stack = [];
    this.definitions.clear();
  }
}

const ZERO = new THREE.Vector3(0, 0, 0);
