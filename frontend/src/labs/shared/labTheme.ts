/**
 * Light and dark mode in the hardware labs.
 *
 * A lab is its own page entry, so it does not get the site's inline theme
 * bootstrap (index.html, whose hash is in the CSP). It reads the same choice
 * the same way instead: the `qcb-theme` key in localStorage, else the system
 * preference, written as `data-theme` on <html>. The toggle in the masthead
 * goes through lib/themeMode.js, so a choice made in a lab is the site's
 * choice too.
 *
 * Each lab's tokens.css carries a `:root[data-theme="dark"]` block. The 3D
 * scene cannot read CSS, so the renderer's clear colour, the fog and the
 * floor take the `--scene-ground` and `--scene-floor` tokens through
 * `sceneColors()` and follow `onLabThemeChange()`.
 */

import { currentMode, subscribeMode } from "../../lib/themeMode.js";

export type LabMode = "light" | "dark";

/** Writes the stored or system mode on <html>. Call before the first render. */
export function applyLabTheme(): LabMode {
  const mode = currentMode() as LabMode;
  document.documentElement.setAttribute("data-theme", mode);
  return mode;
}

function readColor(name: string, fallback: number): number {
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const hex = /^#([0-9a-f]{6})$/i.exec(raw);
    return hex ? parseInt(hex[1], 16) : fallback;
  } catch {
    return fallback;
  }
}

/** The page colour the canvas clears to and fogs toward, and the floor tint. */
export function sceneColors(): { ground: number; floor: number } {
  return {
    ground: readColor("--scene-ground", 0xf6f7fb),
    floor: readColor("--scene-floor", 0xe6e9f0),
  };
}

/** The room shell's surfaces: wall, ceiling, trim and the light panels' glow. */
export function roomColors(): { wall: number; ceiling: number; trim: number; light: number } {
  return {
    wall: readColor("--scene-wall", 0xe9ecf3),
    ceiling: readColor("--scene-ceiling", 0xf1f2f6),
    trim: readColor("--scene-trim", 0x8b93a7),
    light: readColor("--scene-light", 0xfff6e6),
  };
}

/** Calls back with the new mode whenever the reader or the system changes it. */
export function onLabThemeChange(listener: (mode: LabMode) => void): () => void {
  return subscribeMode((mode: string) => listener(mode === "dark" ? "dark" : "light"));
}
