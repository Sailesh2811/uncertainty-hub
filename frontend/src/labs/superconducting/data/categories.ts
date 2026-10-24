import type { Category } from "./schema";

/**
 * Category colours, in one place. The panel, the rail, the hover callout and
 * the 3D annotation markers all read from here, so the markers and the
 * interface cannot drift apart. `color` is for WebGL, which cannot read a CSS
 * variable; it matches the marker hues the lab has always drawn.
 */
export const CATEGORIES: Record<Category, { label: string; color: string; cssVar: string }> = {
  cryogenic: { label: "Cryogenic", color: "#5aa8f0", cssVar: "var(--cat-cryogenic)" },
  quantum: { label: "Quantum", color: "#9d8cf5", cssVar: "var(--cat-quantum)" },
  control: { label: "Control", color: "#f06ab4", cssVar: "var(--cat-control)" },
  readout: { label: "Readout", color: "#7fe3c0", cssVar: "var(--cat-readout)" },
  classical: { label: "Classical", color: "#e2c15f", cssVar: "var(--cat-classical)" },
  interconnect: { label: "Interconnect", color: "#8f9db0", cssVar: "var(--cat-interconnect)" },
};

export const categoryColor = (c: Category) => CATEGORIES[c]?.color ?? "#8f9db0";
export const categoryVar = (c: Category) => CATEGORIES[c]?.cssVar ?? "var(--cat-interconnect)";
