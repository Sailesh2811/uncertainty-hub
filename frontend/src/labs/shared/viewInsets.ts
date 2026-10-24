import type * as THREE from "three";

/**
 * Keeps the model centred in the part of the canvas the panels leave free.
 *
 * The canvas is full bleed under the chrome, so a part the camera frames at
 * the canvas centre sat half behind the inspector on a laptop screen, and its
 * marker (and callout) under the panel. The projection is shifted with
 * `setViewOffset` rather than the canvas resized, so picking and the markers,
 * which both go through the projection matrix, stay correct. The shift eases
 * over a few frames, because a panel opening on a click would otherwise jump
 * the whole scene sideways; with reduced motion it is a cut.
 */
export type Insets = { left: number; right: number; bottom: number };

const EASE_PER_SECOND = 9;

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export class ViewInsets {
  private target: Insets = { left: 0, right: 0, bottom: 0 };
  private current: Insets = { left: 0, right: 0, bottom: 0 };

  set(partial: Partial<Insets>) {
    for (const key of ["left", "right", "bottom"] as const) {
      const value = partial[key];
      if (value !== undefined) this.target[key] = Math.max(0, Math.round(value));
    }
  }

  /** Advances the ease; returns true when the offset moved this frame. */
  step(delta: number): boolean {
    const instant = reducedMotion();
    const k = instant ? 1 : 1 - Math.exp(-EASE_PER_SECOND * delta);
    let moved = false;
    for (const key of ["left", "right", "bottom"] as const) {
      const gap = this.target[key] - this.current[key];
      if (gap === 0) continue;
      moved = true;
      this.current[key] = Math.abs(gap) < 0.5 ? this.target[key] : this.current[key] + gap * k;
    }
    return moved;
  }

  apply(camera: THREE.PerspectiveCamera, width: number, height: number) {
    const { left, right, bottom } = this.current;
    // An inset that leaves under a fifth of the canvas is a phone sheet or a
    // measuring error; centring on a sliver would push the model off screen.
    const x = left + right < width * 0.8 ? (right - left) / 2 : 0;
    const y = bottom < height * 0.8 ? bottom / 2 : 0;
    if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) camera.clearViewOffset();
    else camera.setViewOffset(width, height, x, y, width, height);
    camera.updateProjectionMatrix();
  }
}

/** Panels docked to the left and right columns on desktop. */
const LEFT = ".rail";
const RIGHT = ".panel, .modules, .stack, .glossary";

/**
 * The side insets the docked panels take, from their rects. Below the phone
 * breakpoint the panels are sheets over a canvas that already stops above
 * them, so there is nothing to offset.
 */
export function sideInsets(root: ParentNode | null, origin: DOMRect | null): { left: number; right: number } {
  if (!root || !origin || origin.width <= 760) return { left: 0, right: 0 };
  const visible = (element: Element) => {
    const r = element.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return null;
    if (element.closest('[data-hidden="true"]')) return null;
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") return null;
    return r;
  };
  let left = 0;
  root.querySelectorAll(LEFT).forEach((element) => {
    const r = visible(element);
    if (r) left = Math.max(left, r.right - origin.left);
  });
  let right = 0;
  root.querySelectorAll(RIGHT).forEach((element) => {
    const r = visible(element);
    if (r) right = Math.max(right, origin.right - r.left);
  });
  // The authored home and view poses already allow for the rail, so the
  // left inset only counts while the inspector also takes the right side;
  // shifting a balanced overview right would crop its far end.
  return right > 0 ? { left, right } : { left: 0, right: 0 };
}
