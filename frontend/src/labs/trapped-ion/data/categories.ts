import type { Category } from "./schema";

/**
 * Category colours, in one place. Panels, the rail, the hover callout and the
 * 3D annotation markers all read from here, so the markers and the interface
 * can never drift apart. Laser colours are separate (`data/lasers.ts`) and
 * follow wavelength; these are for kinds of hardware.
 */
export const CATEGORIES: Record<Category, { label: string; color: string; cssVar: string }> = {
  vacuum: { label: "Vacuum", color: "#2f6f9f", cssVar: "var(--cat-vacuum)" },
  trap: { label: "Trap", color: "#9a6a12", cssVar: "var(--cat-trap)" },
  ion: { label: "Ion", color: "#7a2fb5", cssVar: "var(--cat-ion)" },
  laser: { label: "Optics", color: "#4338ca", cssVar: "var(--cat-laser)" },
  rf: { label: "RF and DC", color: "#b4561b", cssVar: "var(--cat-rf)" },
  control: { label: "Control", color: "#b02f7d", cssVar: "var(--cat-control)" },
  detection: { label: "Detection", color: "#1a8163", cssVar: "var(--cat-detection)" },
  classical: { label: "Classical", color: "#7a6a2a", cssVar: "var(--cat-classical)" },
  support: { label: "Support", color: "#6f6558", cssVar: "var(--cat-support)" },
  interconnect: { label: "Fibre and cable", color: "#4b6f8a", cssVar: "var(--cat-interconnect)" },
};

export const categoryColor = (c: Category) => CATEGORIES[c]?.color ?? "#6f6558";
export const categoryVar = (c: Category) => CATEGORIES[c]?.cssVar ?? "var(--cat-support)";
