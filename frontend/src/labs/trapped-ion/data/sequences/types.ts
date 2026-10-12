import type { ComponentId, StageId } from "../schema";
import type { LaserId } from "../lasers";

/**
 * A guided experience, expressed as data.
 *
 * The guided tour, "follow a gate" and the scale descent are the same
 * primitive in different clothing: an ordered list of (move the camera,
 * isolate something, say something) steps. Making that a data type rather than
 * three bespoke components means a new guided experience is a new file, and
 * the director that plays them stays one small object.
 */
export type Step = {
  id: string;
  /** Component to select and frame. */
  component?: ComponentId;
  /** Stage to be in before this step runs; the director descends or ascends. */
  stage?: StageId;
  /** Parts to keep lit. Defaults to `component`. */
  isolate?: ComponentId[];
  /** Strip-down amount to animate to for this step. */
  explode?: number;
  /** Highlights a leg of the signal path while this step is on screen. */
  signalSegment?: string;
  /** Lasers whose beams light up in this step; others dim. */
  beams?: LaserId[];
  /** Simulation tab to open in the dock, so the text and the computation share the screen. */
  sim?: string;
  /**
   * A named lab view (`data/views.ts`) to frame instead of the component.
   * The component is still selected and lit; only the camera differs.
   */
  view?: string;
  /** Trap form to show on the trap stage. */
  trapForm?: "rod" | "surface";
  title: string;
  body: string;
  /** Overrides the default dwell when the sequence is auto-playing. */
  dwellMs?: number;
};

export type Sequence = {
  id: string;
  title: string;
  /** Short name for the mode bar. */
  shortTitle?: string;
  subtitle: string;
  steps: Step[];
};
