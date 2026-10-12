import gsap from "gsap";
import { motionDuration } from "@lab-ti/systems/motion";

/**
 * Render-on-demand bookkeeping, lifted from the Anatomy reference and given
 * its own home so every controller can request frames without holding a
 * reference to the whole viewer.
 *
 * The loop draws only when something actually moved. Three things can wake it:
 *   - `invalidate()`, for a discrete change (selection, resize, material swap)
 *   - `busy(seconds)`, for a window during which motion is expected
 *   - a per-frame updater reporting that it has not settled yet
 *
 * `tween()` pairs the two: a GSAP tween that keeps the loop awake for exactly
 * its own duration, so animations never rely on something else happening to
 * request frames.
 */
export class RenderScheduler {
  private dirty = true;
  private busyUntil = 0;

  /** Marks the next frame as needing a draw. */
  invalidate() {
    this.dirty = true;
  }

  /** Keeps the loop drawing for `seconds`, e.g. for the length of a tween. */
  busy(seconds: number) {
    if (seconds <= 0) {
      this.dirty = true;
      return;
    }
    this.busyUntil = Math.max(this.busyUntil, performance.now() + seconds * 1000);
    this.dirty = true;
  }

  /**
   * A GSAP tween that keeps the render loop awake for its duration.
   *
   * Honours reduced motion: when the user asks for less motion the tween runs
   * with zero duration, which GSAP applies as an immediate set — the end state
   * still arrives, it simply does not travel.
   */
  tween(target: gsap.TweenTarget, vars: gsap.TweenVars): gsap.core.Tween {
    const requested = (vars.duration as number | undefined) ?? 0.5;
    const duration = motionDuration(requested);
    this.busy(duration + 0.05);
    const onUpdate = vars.onUpdate;
    return gsap.to(target, {
      ...vars,
      duration,
      onUpdate: (...args: unknown[]) => {
        this.dirty = true;
        (onUpdate as ((...a: unknown[]) => void) | undefined)?.(...args);
      },
    });
  }

  /** A timeline whose every update wakes the loop. */
  timeline(vars: gsap.TimelineVars = {}): gsap.core.Timeline {
    const onUpdate = vars.onUpdate;
    return gsap.timeline({
      ...vars,
      onUpdate: (...args: unknown[]) => {
        this.dirty = true;
        (onUpdate as ((...a: unknown[]) => void) | undefined)?.(...args);
      },
    });
  }

  /**
   * Called once per frame. Returns whether this frame should be drawn, and
   * clears the dirty flag. `settled` lets per-frame animators (easing markers,
   * damped controls) hold the loop open until they come to rest.
   */
  shouldRender(settled: boolean): boolean {
    const now = performance.now();
    const withinBusyWindow = now < this.busyUntil;
    const draw = this.dirty || withinBusyWindow || !settled;
    this.dirty = withinBusyWindow || !settled;
    return draw;
  }
}
