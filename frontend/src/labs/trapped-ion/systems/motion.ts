/**
 * Reduced-motion policy, shared by the DOM and the 3D layer.
 *
 * The Anatomy reference only honoured `prefers-reduced-motion` in CSS, so its
 * camera easing, auto-rotate and pulsing markers all kept running for users
 * who asked for less motion. Here the engine consults this module directly:
 * durations collapse to zero, idle motion stops, and animated transitions
 * become instant state changes. Nothing becomes unreachable — only still.
 */

type Listener = (reduced: boolean) => void;

const QUERY = "(prefers-reduced-motion: reduce)";

let media: MediaQueryList | null = null;
const listeners = new Set<Listener>();

function query(): MediaQueryList | null {
  if (typeof window === "undefined" || !window.matchMedia) return null;
  if (!media) {
    media = window.matchMedia(QUERY);
    media.addEventListener("change", () => {
      for (const listener of listeners) listener(prefersReducedMotion());
    });
  }
  return media;
}

export function prefersReducedMotion(): boolean {
  return query()?.matches ?? false;
}

export function onReducedMotionChange(listener: Listener): () => void {
  query();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Scales an intended animation duration. Returns 0 when the user asked for
 * reduced motion, which callers must treat as "apply the end state now"
 * rather than "animate very fast".
 */
export function motionDuration(seconds: number): number {
  return prefersReducedMotion() ? 0 : seconds;
}

/** True when idle/ambient motion (auto-rotate, pulsing, drifting) is allowed. */
export function ambientMotionAllowed(): boolean {
  return !prefersReducedMotion();
}
