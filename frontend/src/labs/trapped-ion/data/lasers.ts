/**
 * Every light source and drive field in the machine, and how each is drawn.
 *
 * The colour system is driven by wavelength. Visible beams use a colour close
 * to what the eye would see, darkened so it holds contrast on paper. UV and
 * IR beams are invisible in reality: they are drawn in a stylised hue (violet
 * for UV, crimson for IR) with a hatched or dashed pattern, and every label
 * and panel says "invisible". Microwave and RF are not light at all, so they
 * use a separate style: a rippling ribbon rather than a beam.
 */

export type LaserId =
  | "pi-399"
  | "pi-422"
  | "pi-553"
  | "ionise-369"
  | "cool-369"
  | "repump-935"
  | "raman-355"
  | "cool-397"
  | "repump-866"
  | "quench-854"
  | "qubit-729"
  | "cool-493"
  | "repump-650"
  | "qubit-1762"
  | "cool-422"
  | "repump-1092"
  | "qubit-674"
  | "microwave"
  | "rf-trap"
  | "eom-sideband";

export type BeamStyle = "solid" | "hatch" | "dashed" | "ribbon";
export type Band = "visible" | "uv" | "ir" | "microwave" | "rf";

export type Laser = {
  id: LaserId;
  label: string;
  band: Band;
  /** Vacuum wavelength, nm. Absent for microwave and RF. */
  wavelengthNm?: number;
  /** Frequency for microwave and RF, GHz. */
  frequencyGHz?: number;
  /** Stylised display colour. */
  color: string;
  style: BeamStyle;
  /** True where the real beam cannot be seen by eye. */
  invisible: boolean;
  /** Short note on how it is generated. */
  source: string;
};

export const LASERS: Record<LaserId, Laser> = {
  // ------------------------------------------------------------------ UV
  "cool-369": {
    id: "cool-369",
    label: "369.5 nm cooling and detection",
    band: "uv",
    wavelengthNm: 369.5,
    color: "#6d28d9",
    style: "hatch",
    invisible: true,
    source: "Frequency-doubled 739 nm diode laser, sidebands from fibre EOMs at 2.1 GHz and 14.7 GHz",
  },
  "ionise-369": {
    id: "ionise-369",
    label: "369.5 nm photoionization",
    band: "uv",
    wavelengthNm: 369.5,
    color: "#7c3aed",
    style: "hatch",
    invisible: true,
    source: "Same laser as cooling, sent through the loading path",
  },
  "raman-355": {
    id: "raman-355",
    label: "355 nm Raman",
    band: "uv",
    wavelengthNm: 355,
    color: "#a21caf",
    style: "hatch",
    invisible: true,
    source: "Frequency-tripled mode-locked Nd:YVO4, 76 MHz repetition rate, split and shifted by AOMs",
  },
  // ------------------------------------------------------------- violet
  "pi-399": {
    id: "pi-399",
    label: "399 nm photoionization",
    band: "visible",
    wavelengthNm: 398.9,
    color: "#4338ca",
    style: "solid",
    invisible: false,
    source: "External-cavity diode laser, locked to a neutral Yb vapour reference",
  },
  "pi-422": {
    id: "pi-422",
    label: "422.7 nm calcium photoionization",
    band: "visible",
    wavelengthNm: 422.7,
    color: "#2563eb",
    style: "solid",
    invisible: false,
    source: "External-cavity diode laser",
  },
  "pi-553": {
    id: "pi-553",
    label: "553.5 nm barium photoionization",
    band: "visible",
    wavelengthNm: 553.5,
    color: "#15803d",
    style: "solid",
    invisible: false,
    source: "Frequency-doubled fibre laser or diode laser",
  },
  "cool-397": {
    id: "cool-397",
    label: "397 nm calcium cooling",
    band: "visible",
    wavelengthNm: 396.85,
    color: "#4f46e5",
    style: "solid",
    invisible: false,
    source: "External-cavity diode laser",
  },
  "cool-422": {
    id: "cool-422",
    label: "422 nm strontium cooling",
    band: "visible",
    wavelengthNm: 421.67,
    color: "#1d4ed8",
    style: "solid",
    invisible: false,
    source: "External-cavity diode laser",
  },
  "cool-493": {
    id: "cool-493",
    label: "493 nm barium cooling",
    band: "visible",
    wavelengthNm: 493.4,
    color: "#0e9f9a",
    style: "solid",
    invisible: false,
    source: "Frequency-doubled 987 nm laser",
  },
  // ---------------------------------------------------------- red and IR
  "repump-650": {
    id: "repump-650",
    label: "650 nm barium repump",
    band: "visible",
    wavelengthNm: 649.9,
    color: "#ea580c",
    style: "solid",
    invisible: false,
    source: "External-cavity diode laser",
  },
  "qubit-674": {
    id: "qubit-674",
    label: "674 nm strontium qubit",
    band: "visible",
    wavelengthNm: 674,
    color: "#dc2626",
    style: "solid",
    invisible: false,
    source: "Ultra-stable cavity-locked diode laser",
  },
  "qubit-729": {
    id: "qubit-729",
    label: "729 nm calcium qubit",
    band: "visible",
    wavelengthNm: 729.15,
    color: "#d90f1f",
    style: "solid",
    invisible: false,
    source: "Ultra-stable cavity-locked Ti:sapphire or diode laser, sub-hertz linewidth",
  },
  "repump-935": {
    id: "repump-935",
    label: "935 nm repump",
    band: "ir",
    wavelengthNm: 935.2,
    color: "#9a3412",
    style: "dashed",
    invisible: true,
    source: "Diode laser with a 3.07 GHz EOM sideband",
  },
  "repump-866": {
    id: "repump-866",
    label: "866 nm calcium repump",
    band: "ir",
    wavelengthNm: 866.2,
    color: "#b45309",
    style: "dashed",
    invisible: true,
    source: "Diode laser",
  },
  "quench-854": {
    id: "quench-854",
    label: "854 nm calcium quench",
    band: "ir",
    wavelengthNm: 854.2,
    color: "#be123c",
    style: "dashed",
    invisible: true,
    source: "Diode laser",
  },
  "repump-1092": {
    id: "repump-1092",
    label: "1092 nm strontium repump",
    band: "ir",
    wavelengthNm: 1091.8,
    color: "#a16207",
    style: "dashed",
    invisible: true,
    source: "Fibre or diode laser",
  },
  "qubit-1762": {
    id: "qubit-1762",
    label: "1762 nm barium qubit",
    band: "ir",
    wavelengthNm: 1762,
    color: "#9f1239",
    style: "dashed",
    invisible: true,
    source: "Cavity-locked fibre laser",
  },
  // ------------------------------------------------------- not light at all
  microwave: {
    id: "microwave",
    label: "12.6428 GHz microwave",
    band: "microwave",
    frequencyGHz: 12.6428,
    color: "#0f766e",
    style: "ribbon",
    invisible: true,
    source: "Synthesiser into a waveguide horn outside the chamber",
  },
  "eom-sideband": {
    id: "eom-sideband",
    label: "EOM sideband drive",
    band: "microwave",
    frequencyGHz: 14.7478,
    color: "#0f766e",
    style: "ribbon",
    invisible: true,
    source: "RF synthesiser into a resonant fibre EOM",
  },
  "rf-trap": {
    id: "rf-trap",
    label: "Trap RF drive",
    band: "rf",
    frequencyGHz: 0.022,
    color: "#475569",
    style: "ribbon",
    invisible: true,
    source: "Amplifier into a helical resonator",
  },
};

export const LASER_IDS = Object.keys(LASERS) as LaserId[];

export function laser(id: LaserId): Laser {
  return LASERS[id];
}

/** CSS custom property name for a laser colour, for example `--laser-cool-369`. */
export const laserVar = (id: LaserId) => `--laser-${id}`;

/**
 * Publishes the laser colours as CSS custom properties so panels, chips and
 * charts use exactly the colour the 3D beam does. Called once at start.
 */
export function applyLaserTokens(root: HTMLElement = document.documentElement) {
  for (const l of Object.values(LASERS)) root.style.setProperty(laserVar(l.id), l.color);
}

/** Human description of how a source is drawn, shown in legends. */
export function styleNote(l: Laser): string {
  switch (l.style) {
    case "hatch":
      return "Ultraviolet. Invisible in reality. Drawn hatched.";
    case "dashed":
      return "Infrared. Invisible in reality. Drawn dashed.";
    case "ribbon":
      return "Not light. A radio or microwave field. Drawn as a rippling ribbon.";
    case "solid":
      return "Visible light, drawn in its approximate colour.";
  }
}

/** Short label for a wavelength or frequency. */
export function spectrumLabel(l: Laser): string {
  if (l.wavelengthNm) return `${l.wavelengthNm} nm`;
  if (l.frequencyGHz !== undefined) {
    return l.frequencyGHz >= 1 ? `${l.frequencyGHz} GHz` : `${l.frequencyGHz * 1000} MHz`;
  }
  return "";
}
