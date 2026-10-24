/**
 * Where a marker's callout may go without covering the lab's own chrome.
 *
 * The callout is a 208px label that tracks a marker on the canvas. It used to
 * pick its side from the marker's position alone (left of centre or right of
 * it), so a marker near the masthead put the label over the title and the way
 * back to the site, and a marker near the inspector put it over the panel the
 * reader was trying to read. Now the viewer asks this module, every frame it
 * moves, for the first of four corners whose box clears every chrome panel
 * and the canvas edge. When none does, or the marker itself is under a panel,
 * the callout is hidden: the selected part's name is already in the panel and
 * the rail, so nothing is lost but a duplicate.
 *
 * Reading eight bounding rects per frame would interleave layout reads with
 * the transform writes, so the rects are cached and refreshed at most every
 * `REFRESH_MS`, or at once after a resize.
 */

export type Box = { left: number; top: number; right: number; bottom: number };
export type Side = "left" | "right";
export type VSide = "above" | "below";
export type Placement = { side: Side; vside: VSide };

/** Every surface a callout must not cover. Hidden elements are skipped. */
export const CHROME_SELECTOR = [
  ".masthead",
  ".actions",
  ".modebar",
  ".rail",
  ".panel",
  ".modules",
  ".stack",
  ".glossary",
  ".dock",
  ".console",
  ".ladder",
  ".toolbar",
  ".breadcrumb",
  ".sequence",
  ".intro-card",
  ".help",
].join(",");

/** The callout body's offsets from its marker, as drawn by `.callout-body`. */
const GAP_X = 24;
const GAP_Y = 14;
/** Room kept between the label and a panel or the canvas edge. */
const MARGIN = 6;
const REFRESH_MS = 250;

const overlaps = (a: Box, b: Box) =>
  a.left < b.right + MARGIN && b.left - MARGIN < a.right && a.top < b.bottom + MARGIN && b.top - MARGIN < a.bottom;

/** The box a callout body of `width` by `height` would occupy in a placement. */
export function calloutBox(x: number, y: number, width: number, height: number, p: Placement): Box {
  const left = p.side === "right" ? x + GAP_X : x - GAP_X - width;
  const top = p.vside === "below" ? y + GAP_Y : y - GAP_Y - height;
  return { left, top, right: left + width, bottom: top + height };
}

/**
 * The first placement, starting from the one the marker's position prefers,
 * whose box stays inside the canvas and clears every block; null when the
 * marker is itself under a block or no corner fits.
 */
export function placeCallout(
  x: number,
  y: number,
  width: number,
  height: number,
  canvas: { width: number; height: number },
  blocks: readonly Box[],
  preferred: Placement,
): Placement | null {
  const marker: Box = { left: x - 4, top: y - 4, right: x + 4, bottom: y + 4 };
  if (blocks.some((block) => overlaps(marker, block))) return null;
  const flipSide = (s: Side): Side => (s === "right" ? "left" : "right");
  const flipV = (v: VSide): VSide => (v === "below" ? "above" : "below");
  const order: Placement[] = [
    preferred,
    { side: preferred.side, vside: flipV(preferred.vside) },
    { side: flipSide(preferred.side), vside: preferred.vside },
    { side: flipSide(preferred.side), vside: flipV(preferred.vside) },
  ];
  for (const p of order) {
    const box = calloutBox(x, y, width, height, p);
    if (box.left < MARGIN || box.top < MARGIN || box.right > canvas.width - MARGIN || box.bottom > canvas.height - MARGIN) {
      continue;
    }
    if (!blocks.some((block) => overlaps(box, block))) return p;
  }
  return null;
}

/** A throttled snapshot of the chrome's rects, relative to `origin`. */
export class ChromeRects {
  private boxes: Box[] = [];
  private readAt = -Infinity;
  private observer: MutationObserver | null = null;
  private resizer: ResizeObserver | null = null;
  private pending = 0;

  /**
   * `onChange` runs (once per frame at most) when a panel opens, closes or
   * changes size. The viewer only repaints while something moves, so without
   * it a panel that opens after the camera settles would never be seen.
   */
  constructor(
    private readonly root: () => HTMLElement | null,
    private readonly origin: () => DOMRect | null,
    private readonly onChange: () => void = () => {},
  ) {}

  /** Starts watching the chrome without waiting for the first callout. */
  start() {
    const root = this.root();
    if (root) this.watch(root);
  }

  /** Forces the next `get` to re-read, after a resize or a panel opening. */
  invalidate() {
    this.readAt = -Infinity;
  }

  dispose() {
    this.observer?.disconnect();
    this.resizer?.disconnect();
    cancelAnimationFrame(this.pending);
  }

  private changed = () => {
    this.invalidate();
    if (this.pending) return;
    this.pending = requestAnimationFrame(() => {
      this.pending = 0;
      this.onChange();
    });
  };

  private watch(root: HTMLElement) {
    if (this.observer) return;
    this.resizer = new ResizeObserver(this.changed);
    const observeAll = () =>
      root.querySelectorAll<HTMLElement>(CHROME_SELECTOR).forEach((element) => this.resizer?.observe(element));
    observeAll();
    this.observer = new MutationObserver((records) => {
      // The callout's own transform is written every frame; it is not chrome.
      if (records.every((r) => (r.target as Element).closest?.(".callout"))) return;
      observeAll();
      this.changed();
    });
    this.observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-hidden", "hidden", "open", "data-open", "data-sequence", "data-rail"],
    });
  }

  get(now = performance.now()): readonly Box[] {
    if (now - this.readAt < REFRESH_MS) return this.boxes;
    this.readAt = now;
    const root = this.root();
    if (root) this.watch(root);
    const origin = this.origin();
    if (!root || !origin) return (this.boxes = []);
    const boxes: Box[] = [];
    root.querySelectorAll<HTMLElement>(CHROME_SELECTOR).forEach((element) => {
      const r = element.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      // The intro fades its wrapper, not the card, so the card's own opacity stays 1.
      if (element.closest('[data-hidden="true"], [aria-hidden="true"]')) return;
      const style = getComputedStyle(element);
      if (style.visibility === "hidden" || style.display === "none" || Number(style.opacity) < 0.05) return;
      boxes.push({ left: r.left - origin.left, top: r.top - origin.top, right: r.right - origin.left, bottom: r.bottom - origin.top });
    });
    this.boxes = boxes;
    return boxes;
  }
}
