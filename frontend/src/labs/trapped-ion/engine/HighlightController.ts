import * as THREE from "three";
import type { RenderScheduler } from "./RenderScheduler";
import { resolvePartId, type PartRegistry } from "./PartRegistry";

type PartState = {
  /** Per-mesh clones, so changing one part never touches another. */
  materials: { mesh: THREE.Mesh; own: THREE.Material[]; shared: THREE.Material | THREE.Material[] }[];
  baseOpacity: number[];
  baseEmissive: THREE.Color[];
  /**
   * Per material, how strongly the emphasis tint applies. Emissive is added
   * on top of the lit surface, so on a near-black housing a tint that merely
   * warms a gold electrode paints the whole thing; dark materials get less.
   */
  emphasisScale: number[];
  dim: number;
  emphasis: number;
};

/**
 * How far a de-emphasised part fades.
 *
 * On a dark ground a part can fade almost to nothing and still leave a
 * silhouette. On paper it fades to the paper, taking the surrounding context
 * with it, so the floor sits higher here, keeping the rest of the machine
 * present as a ghost rather than deleting it.
 */
const DIM_FLOOR = 0.22;

/**
 * Per-part highlight, dim and isolation.
 *
 * The Anatomy reference has no equivalent: with no mesh-to-id mapping, the
 * only "highlight" available to it is growing a floating marker. Here a
 * selected part brightens and everything unrelated fades back, which is what
 * makes a dense assembly readable.
 *
 * Two implementation notes:
 *
 *  - Materials are cloned lazily, on first touch, and only for the parts that
 *    are actually manipulated. Cloning the whole machine up front would
 *    multiply draw calls for no benefit.
 *
 *  - A dimmed part must stop writing depth. This is the one place the
 *    reference's technique had to be dropped rather than reused: it fades a
 *    single solid organ *in*, with nothing behind it, and uses a depth-only
 *    prepass so the organ never shows its own interior. Here the whole point
 *    of fading a shell is to see what is inside it, and a depth prepass would
 *    keep occluding exactly the part being revealed. So dimmed parts render
 *    with `depthWrite = false` and after the opaque pass, and the ghosted
 *    shield genuinely becomes a window.
 */
export class HighlightController {
  private states = new Map<string, PartState>();
  private dimmed = new Set<string>();
  private emphasised = new Set<string>();
  private accent = new THREE.Color("#7a2fb5");

  constructor(
    private registry: PartRegistry,
    private scheduler: RenderScheduler,
  ) {}

  setAccent(color: THREE.ColorRepresentation) {
    this.accent.set(color);
  }

  private state(id: string): PartState | null {
    const existing = this.states.get(id);
    if (existing) return existing;

    const entry = this.registry.get(id);
    if (!entry || entry.meshes.length === 0) return null;

    const state: PartState = {
      materials: [],
      baseOpacity: [],
      baseEmissive: [],
      emphasisScale: [],
      dim: 1,
      emphasis: 0,
    };

    for (const mesh of entry.meshes) {
      // A part owns only the meshes it is the innermost tag of. Without this,
      // dimming a parent (a rack, the laser table) also cloned and faded the
      // meshes of the parts nested in it (an instrument, a laser head), and
      // the child's own state then captured that faded clone as its base, so
      // a selected child rendered as a ghost. Nested parts get their own state.
      if (resolvePartId(mesh) !== id) continue;
      // Meshes that drive their own visibility (the magnetic shield, shown
      // only on request) are left to the controller.
      if (mesh.userData.noHighlight) continue;
      const shared = mesh.material;
      const list = Array.isArray(shared) ? shared : [shared];
      const own = list.map((m) => m.clone());
      state.materials.push({ mesh, own, shared });
      for (const material of own) {
        state.baseOpacity.push("opacity" in material ? material.opacity : 1);
        state.baseEmissive.push(
          material instanceof THREE.MeshStandardMaterial
            ? material.emissive.clone()
            : new THREE.Color(0x000000),
        );
        const standard = material as THREE.MeshStandardMaterial;
        const colour = standard.color;
        const luminance = colour ? 0.2126 * colour.r + 0.7152 * colour.g + 0.0722 * colour.b : 0.5;
        // A textured surface (a faceplate, a label) carries its colour in the
        // map and leaves `color` white, so its luminance says nothing; those
        // are mostly dark instrument fronts and get the dark-surface scale.
        state.emphasisScale.push(standard.map ? 0.3 : THREE.MathUtils.clamp(0.25 + luminance * 2.2, 0.25, 1));
      }
      mesh.material = Array.isArray(shared) ? own : own[0]!;
    }

    this.states.set(id, state);
    return state;
  }

  /**
   * Emphasises `ids` and fades everything else in `scope`.
   * Passing an empty selection restores the whole scope.
   */
  isolate(ids: string[], scope: string[], options: { duration?: number; dim?: number } = {}) {
    const duration = options.duration ?? 0.55;
    const dimTo = options.dim ?? DIM_FLOOR;

    const keep = new Set<string>();
    for (const id of ids) {
      keep.add(id);
      // Keeping the subtree visible matters: isolating "the trap body" must
      // not fade out the plate and shield that make it up.
      for (const child of this.registry.subtreeIds(id)) keep.add(child);
    }

    for (const id of scope) {
      const shouldDim = keep.size > 0 && !keep.has(id);
      this.setDim(id, shouldDim ? dimTo : 1, duration);
      if (shouldDim) this.dimmed.add(id);
      else this.dimmed.delete(id);
    }

    for (const id of [...this.emphasised]) this.setEmphasis(id, 0, duration);
    this.emphasised.clear();
    // Emphasis covers the whole selected subtree, now that each part owns
    // only its own meshes.
    for (const id of keep) {
      if (!ids.length) break;
      this.setEmphasis(id, 1, duration);
      this.emphasised.add(id);
    }
  }

  /** Momentary emphasis without dimming anything — used for hover. */
  hover(id: string | null, duration = 0.18) {
    for (const current of [...this.emphasised]) {
      if (current === id) continue;
      this.setEmphasis(current, 0, duration);
      this.emphasised.delete(current);
    }
    if (id) {
      for (const part of this.registry.subtreeIds(id)) {
        this.setEmphasis(part, 0.7, duration);
        this.emphasised.add(part);
      }
    }
  }

  private setEmphasis(id: string, to: number, duration: number) {
    const state = this.state(id);
    if (!state) return;
    const proxy = { value: state.emphasis };
    this.scheduler.tween(proxy, {
      value: to,
      duration,
      ease: "power2.out",
      onUpdate: () => {
        state.emphasis = proxy.value;
        this.applyEmphasis(state);
      },
    });
  }

  private applyEmphasis(state: PartState) {
    let index = 0;
    for (const record of state.materials) {
      for (const material of record.own) {
        if (material instanceof THREE.MeshStandardMaterial) {
          const base = state.baseEmissive[index] ?? new THREE.Color(0x000000);
          // Restrained: on a light ground most of the "this one" signal comes
          // from the surrounding parts fading, so the emissive lift only has
          // to confirm the selection, not shout it.
          // Scaled down on dark materials: a tint over a whole black housing
          // reads as paint, not as emphasis.
          const scale = state.emphasisScale[index] ?? 1;
          material.emissive.copy(base).lerp(this.accent, state.emphasis * 0.26 * scale);
          material.emissiveIntensity = 0.08 + state.emphasis * 0.36 * scale;
        }
        index += 1;
      }
    }
  }

  private setDim(id: string, to: number, duration: number) {
    const state = this.state(id);
    if (!state) return;
    if (Math.abs(state.dim - to) < 0.001) return;

    const proxy = { value: state.dim };
    this.scheduler.tween(proxy, {
      value: to,
      duration,
      ease: "power2.inOut",
      onUpdate: () => {
        state.dim = proxy.value;
        this.applyDim(state);
      },
      onComplete: () => {
        if (to < 0.999) return;
        // Restore each material to its own resting state: opaque parts rejoin
        // the opaque pass and stop paying for blending, and parts that are
        // translucent by design (a shield, a resonator can) go back to their
        // own opacity rather than turning solid.
        let index = 0;
        for (const record of state.materials) {
          const isBeam = record.own.some((m) => m.userData.beam);
          record.mesh.renderOrder = isBeam ? 3 : 0;
          for (const material of record.own) {
            const base = state.baseOpacity[index] ?? 1;
            index += 1;
            material.opacity = base;
            // Beams blend by design; they only ever fade, never turn opaque.
            if (material.userData.beam) continue;
            material.transparent = base < 0.999;
            material.depthWrite = base >= 0.999;
          }
        }
      },
    });
  }

  private applyDim(state: PartState) {
    let index = 0;
    const faded = state.dim < 0.999;
    for (const record of state.materials) {
      // Ghosted parts draw last and stop writing depth, so whatever they
      // enclose is visible through them.
      const isBeam = record.own.some((m) => m.userData.beam);
      record.mesh.renderOrder = isBeam ? 3 : faded ? 2 : 0;
      for (const material of record.own) {
        const base = state.baseOpacity[index] ?? 1;
        const target = base * state.dim;
        material.opacity = target;
        if (!material.userData.beam) {
          material.transparent = faded || base < 0.999;
          material.depthWrite = !faded && base >= 0.999;
        }
        index += 1;
      }
    }
  }

  /** Drops all emphasis and dimming. */
  reset(duration = 0.4) {
    const ids = [...this.states.keys()];
    for (const id of ids) {
      this.setDim(id, 1, duration);
      this.setEmphasis(id, 0, duration);
    }
    this.dimmed.clear();
    this.emphasised.clear();
  }

  /** Restores shared materials and releases every clone. */
  dispose() {
    for (const state of this.states.values()) {
      for (const record of state.materials) {
        record.mesh.material = record.shared;
        for (const material of record.own) material.dispose();
      }
    }
    this.states.clear();
    this.dimmed.clear();
    this.emphasised.clear();
  }
}
