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
  | "microwave"
  // Neutral atom machine. Colour follows wavelength.
  | "cool-780"
  | "repump-780"
  | "image-780"
  | "pushout-780"
  | "pump-780"
  | "d1-795"
  | "raman-795"
  | "ryd-780"
  | "ryd-480"
  | "ryd-420"
  | "ryd-1013"
  | "tweezer-850"
  | "rf-aod"
  | "cool-852"
  | "d1-894"
  | "ryd-509"
  | "mot-399"
  | "mot-556"
  | "clock-578"
  | "ryd-302"
  | "erase-649"
  | "cool-461"
  | "mot-689"
  | "tweezer-813"
  | "clock-698"
  | "ryd-317"
  | "repump-679";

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
  // ------------------------------------------------------- neutral atoms: rubidium
  "cool-780": {
    id: "cool-780",
    label: "780 nm cooling (D2)",
    band: "visible",
    wavelengthNm: 780.24,
    color: "#b3141d",
    style: "solid",
    invisible: false,
    source: "Distributed-feedback or external-cavity diode laser, tapered amplifier, locked to a rubidium vapor cell",
  },
  "repump-780": {
    id: "repump-780",
    label: "780 nm repump",
    band: "visible",
    wavelengthNm: 780.24,
    color: "#b3141d",
    style: "solid",
    invisible: false,
    source: "Second diode laser near the F = 1 to F' = 2 line, or a 6.8 GHz sideband of the cooling laser",
  },
  "image-780": {
    id: "image-780",
    label: "780 nm imaging",
    band: "visible",
    wavelengthNm: 780.24,
    color: "#b3141d",
    style: "solid",
    invisible: false,
    source: "Cooling laser through its own acousto-optic modulator and fiber, red-detuned for imaging in the tweezers",
  },
  "pushout-780": {
    id: "pushout-780",
    label: "780 nm push-out",
    band: "visible",
    wavelengthNm: 780.24,
    color: "#b3141d",
    style: "solid",
    invisible: false,
    source: "Resonant pulse on the cycling transition that removes atoms in F = 2 before imaging",
  },
  "pump-780": {
    id: "pump-780",
    label: "780 nm optical pumping",
    band: "visible",
    wavelengthNm: 780.24,
    color: "#b3141d",
    style: "solid",
    invisible: false,
    source: "Pi-polarized light on F = 2 to F' = 2 plus repump, along the quantization field",
  },
  "d1-795": {
    id: "d1-795",
    label: "795 nm D1 (gray molasses)",
    band: "ir",
    wavelengthNm: 794.98,
    color: "#8f1f4e",
    style: "dashed",
    invisible: true,
    source: "External-cavity diode laser with a 6.8 GHz sideband from a fiber EOM",
  },
  "raman-795": {
    id: "raman-795",
    label: "795 nm Raman",
    band: "ir",
    wavelengthNm: 794.98,
    color: "#a12a5a",
    style: "dashed",
    invisible: true,
    source: "Two tones from one laser through an AOM, detuned tens of GHz from the D1 line",
  },
  "ryd-780": {
    id: "ryd-780",
    label: "780 nm Rydberg lower leg",
    band: "visible",
    wavelengthNm: 780.24,
    color: "#b3141d",
    style: "solid",
    invisible: false,
    source: "Cavity-stabilized 780 nm laser detuned about 1 GHz from the 5P3/2 level",
  },
  "ryd-480": {
    id: "ryd-480",
    label: "480 nm Rydberg upper leg",
    band: "visible",
    wavelengthNm: 479.6,
    color: "#1565d8",
    style: "solid",
    invisible: false,
    source: "Frequency-doubled 960 nm diode laser with a tapered amplifier, locked to an ultrastable cavity",
  },
  "ryd-420": {
    id: "ryd-420",
    label: "420 nm Rydberg lower leg",
    band: "visible",
    wavelengthNm: 420.3,
    color: "#5b3fc9",
    style: "solid",
    invisible: false,
    source: "Frequency-doubled 840 nm laser, alternative ladder through 6P3/2",
  },
  "ryd-1013": {
    id: "ryd-1013",
    label: "1013 nm Rydberg upper leg",
    band: "ir",
    wavelengthNm: 1012.8,
    color: "#8a2c0d",
    style: "dashed",
    invisible: true,
    source: "Fiber or diode laser with a fiber amplifier, alternative ladder through 6P3/2",
  },
  "tweezer-850": {
    id: "tweezer-850",
    label: "Tweezer light (850 nm default)",
    band: "ir",
    wavelengthNm: 850,
    color: "#d9480f",
    style: "dashed",
    invisible: true,
    source: "Ti:sapphire or high-power diode laser, 800 to 1064 nm, power-stabilized and sent through the SLM or AODs",
  },
  "rf-aod": {
    id: "rf-aod",
    label: "AOD radio-frequency drive",
    band: "rf",
    frequencyGHz: 0.08,
    color: "#475569",
    style: "ribbon",
    invisible: true,
    source: "Arbitrary waveform generator summing tens of 70 to 100 MHz tones into an amplifier",
  },
  // ------------------------------------------------------- neutral atoms: caesium
  "cool-852": {
    id: "cool-852",
    label: "852 nm cooling (Cs D2)",
    band: "ir",
    wavelengthNm: 852.35,
    color: "#7a1530",
    style: "dashed",
    invisible: true,
    source: "Diode laser locked to a caesium vapor cell",
  },
  "d1-894": {
    id: "d1-894",
    label: "894 nm D1 (Cs)",
    band: "ir",
    wavelengthNm: 894.59,
    color: "#6b1d45",
    style: "dashed",
    invisible: true,
    source: "Diode laser for gray molasses and optical pumping",
  },
  "ryd-509": {
    id: "ryd-509",
    label: "509 nm Rydberg upper leg (Cs)",
    band: "visible",
    wavelengthNm: 508.9,
    color: "#1f9d55",
    style: "solid",
    invisible: false,
    source: "Frequency-doubled 1018 nm laser, two-photon ladder through 6P3/2",
  },
  // ------------------------------------------------------- neutral atoms: ytterbium
  "mot-399": {
    id: "mot-399",
    label: "399 nm cooling and imaging (Yb)",
    band: "visible",
    wavelengthNm: 398.91,
    color: "#6d3fd0",
    style: "solid",
    invisible: false,
    source: "Diode laser in an external cavity, for the first MOT stage and fast imaging",
  },
  "mot-556": {
    id: "mot-556",
    label: "556 nm narrow-line MOT (Yb)",
    band: "visible",
    wavelengthNm: 555.8,
    color: "#2f9e44",
    style: "solid",
    invisible: false,
    source: "Frequency-doubled 1112 nm fiber laser, locked to a cavity",
  },
  "clock-578": {
    id: "clock-578",
    label: "578 nm clock (Yb)",
    band: "visible",
    wavelengthNm: 578.4,
    color: "#d9a400",
    style: "solid",
    invisible: false,
    source: "Sum-frequency or doubled laser locked to an ultrastable cavity, drives 1S0 to 3P0",
  },
  "ryd-302": {
    id: "ryd-302",
    label: "302 nm Rydberg (Yb)",
    band: "uv",
    wavelengthNm: 301.8,
    color: "#7c3aed",
    style: "hatch",
    invisible: true,
    source: "Frequency-quadrupled 1208 nm laser, one-photon excitation from 3P0",
  },
  "erase-649": {
    id: "erase-649",
    label: "649 nm erasure check (Yb)",
    band: "visible",
    wavelengthNm: 649.1,
    color: "#d1242a",
    style: "solid",
    invisible: false,
    source: "Diode laser that moves a metastable atom to 3S1 so decay products can be detected",
  },
  // ------------------------------------------------------- neutral atoms: strontium
  "cool-461": {
    id: "cool-461",
    label: "461 nm cooling and imaging (Sr)",
    band: "visible",
    wavelengthNm: 460.86,
    color: "#2150d0",
    style: "solid",
    invisible: false,
    source: "Frequency-doubled 922 nm diode laser",
  },
  "mot-689": {
    id: "mot-689",
    label: "689 nm narrow-line cooling (Sr)",
    band: "visible",
    wavelengthNm: 689.45,
    color: "#c81e2a",
    style: "solid",
    invisible: false,
    source: "Diode laser locked to an ultrastable cavity, 7.5 kHz linewidth transition",
  },
  "tweezer-813": {
    id: "tweezer-813",
    label: "813 nm magic tweezer (Sr)",
    band: "ir",
    wavelengthNm: 813.4,
    color: "#d9480f",
    style: "dashed",
    invisible: true,
    source: "Ti:sapphire laser at the magic wavelength of the clock transition",
  },
  "clock-698": {
    id: "clock-698",
    label: "698 nm clock (Sr)",
    band: "visible",
    wavelengthNm: 698.4,
    color: "#b91c28",
    style: "solid",
    invisible: false,
    source: "Cavity-stabilized diode laser, drives the 1S0 to 3P0 optical qubit",
  },
  "ryd-317": {
    id: "ryd-317",
    label: "317 nm Rydberg (Sr)",
    band: "uv",
    wavelengthNm: 316.6,
    color: "#6d28d9",
    style: "hatch",
    invisible: true,
    source: "Frequency-quadrupled 1266 nm laser, one-photon excitation from 3P0",
  },
  "repump-679": {
    id: "repump-679",
    label: "679 nm repump (Sr)",
    band: "visible",
    wavelengthNm: 679.3,
    color: "#c5252b",
    style: "solid",
    invisible: false,
    source: "Diode laser that returns atoms from the metastable manifold during cooling",
  },
  // ------------------------------------------------------- not light at all
  microwave: {
    id: "microwave",
    label: "6.8347 GHz microwave",
    band: "microwave",
    frequencyGHz: 6.834682,
    color: "#0f766e",
    style: "ribbon",
    invisible: true,
    source: "Synthesiser into a horn or small antenna outside the cell, drives the hyperfine qubit",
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
