import type { ComponentId } from "../schema";

/**
 * A structured learning module.
 *
 * Modules are the reading surface; the component explanations are the
 * reference surface. They must not drift apart, so every module names the
 * component it is about, and the "Show in machine" action takes the reader
 * straight to it. A module whose anchor does not resolve fails the build.
 */
export type ModuleSection = {
  heading: string;
  body: string;
  /** Marks a section as the mathematical treatment, so the UI can defer it. */
  level?: "concept" | "engineering" | "physics" | "mathematics";
};

export type LearningModule = {
  id: string;
  /** Two-digit ordering label shown in the list. */
  number: string;
  title: string;
  summary: string;
  /** Component the camera flies to for "Show in machine". */
  anchor: ComponentId;
  /** Further components worth visiting from this module. */
  alsoSee?: ComponentId[];
  sections: ModuleSection[];
  /** Honest statement of what this module does not cover. */
  caveat?: string;
};
