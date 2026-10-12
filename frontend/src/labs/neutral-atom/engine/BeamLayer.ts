import type * as THREE from "three";
import type { RenderScheduler } from "./RenderScheduler";
import type { Animator } from "./Viewer";
import type { LaserId } from "@lab-na/data/lasers";
import type { BeamMeta } from "@lab-na/geometry/beams";
import { ambientMotionAllowed } from "@lab-na/systems/motion";
import { quality } from "@lab-na/systems/quality";

type Entry = { mesh: THREE.Mesh; meta: BeamMeta; target: number; shown: number };

/** Dim level for a beam that is present but not the subject. */
export const BEAM_DIM = 0.2;
export const BEAM_ON = 1;
export const BEAM_EMPHASISED = 1.5;

/**
 * Drives the beams of the current stage: animation time, fade and which
 * lasers are lit.
 *
 * The beams themselves are ordinary meshes made by the stage builders
 * (`geometry/beams.ts`). This layer finds them after a stage is mounted and
 * owns what changes at run time. It addresses beams by laser id, because that
 * is how the content talks about them: the level diagram lights "the 369.5 nm
 * beam", the circuit schedule lights "the 355 nm beams on ions 1 and 2".
 * Levels ease rather than jump, and the whole layer stops animating under
 * reduced motion, leaving the beams static but still styled.
 */
export class BeamLayer implements Animator {
  private entries: Entry[] = [];
  private time = 0;
  private accumulator = 0;
  private busy = false;

  constructor(private scheduler: RenderScheduler) {}

  /** Collects the beams under `root`. Call after a stage is mounted. */
  attach(root: THREE.Object3D) {
    this.entries = [];
    root.traverse((object) => {
      const meta = object.userData.beam as BeamMeta | undefined;
      if (!meta || !(object as THREE.Mesh).isMesh) return;
      this.entries.push({ mesh: object as THREE.Mesh, meta, target: meta.level, shown: meta.level });
    });
    this.scheduler.invalidate();
  }

  detach() {
    this.entries = [];
  }

  get count() {
    return this.entries.length;
  }

  /** Beams of the given lasers go to `level`; others to `others` if given. */
  light(lasers: LaserId[] | null, level = BEAM_EMPHASISED, others = BEAM_DIM) {
    if (!lasers) {
      for (const e of this.entries) e.target = e.meta.level;
    } else {
      const set = new Set(lasers);
      for (const e of this.entries) e.target = set.has(e.meta.laser) ? level : others;
    }
    this.busy = true;
    this.scheduler.invalidate();
  }

  /** Sets the level of individual beams by id; the others return to their authored level. */
  levelsById(byId: Record<string, number>) {
    for (const e of this.entries) e.target = byId[e.meta.id] ?? e.meta.level;
    this.busy = true;
    this.scheduler.invalidate();
  }

  /** Light a specific beam by id (used by the schedule to address one ion's beam). */
  lightIds(ids: string[], level = BEAM_EMPHASISED, others = BEAM_DIM) {
    const set = new Set(ids);
    for (const e of this.entries) e.target = set.has(e.meta.id) ? level : others;
    this.busy = true;
    this.scheduler.invalidate();
  }

  /** True if a beam of this laser exists in the current stage. */
  has(laser: LaserId): boolean {
    return this.entries.some((e) => e.meta.laser === laser);
  }

  update(delta: number): boolean {
    if (this.entries.length === 0) return true;
    const animate = ambientMotionAllowed();
    let settled = !animate;

    // Fade towards targets (always, even under reduced motion: it is a state
    // change, not ambient motion, so it simply happens faster).
    const rate = animate ? 6 : 60;
    let moving = false;
    for (const e of this.entries) {
      const diff = e.target - e.shown;
      if (Math.abs(diff) > 0.002) {
        e.shown += diff * Math.min(1, rate * delta);
        moving = true;
      } else {
        e.shown = e.target;
      }
    }
    if (!moving) this.busy = false;

    if (animate) {
      this.accumulator += delta;
      const step = 1 / quality().beamFps;
      if (this.accumulator >= step) {
        this.time += this.accumulator;
        this.accumulator = 0;
      } else {
        // Skip this frame's draw if only the throttled clock would change.
        settled = !moving && !this.busy;
      }
    }

    for (const e of this.entries) {
      const material = e.mesh.material as THREE.ShaderMaterial;
      const u = material.uniforms;
      u.uTime!.value = this.time;
      u.uLevel!.value = e.shown;
      u.uFade!.value = material.opacity;
      e.mesh.visible = e.shown > 0.01;
    }
    return settled && !moving;
  }

  dispose() {
    this.entries = [];
  }
}
