import type { ComponentId, StageId } from "../schema";

/**
 * A guided experience, expressed as data.
 *
 * The guided tour, "follow the signal" and the scale descent are the same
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
  /** A simulation tab (data/simulations.ts) to open beside the step. */
  sim?: string;
  title: string;
  body: string;
  /** Overrides the default dwell when the sequence is auto-playing. */
  dwellMs?: number;
};

export type Sequence = {
  id: string;
  title: string;
  subtitle: string;
  steps: Step[];
};
