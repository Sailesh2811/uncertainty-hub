import * as THREE from "three";

/**
 * Procedural surface textures.
 *
 * Every texture here is drawn once on a canvas at load, so there is still no
 * image to download. They exist because untextured PBR metal reads as a
 * plastic toy: what makes a real dilution refrigerator look like one is the
 * machining. Lathe rings on the plates, a grid of tapped holes for mounting
 * hardware, circumferential brushing on turned parts, perforated rack doors.
 *
 * Textures are cached by key and flagged `shared` so stage teardown leaves
 * them alone, the same contract as the shared materials.
 */

const cache = new Map<string, THREE.Texture>();

function canvas(width: number, height: number) {
  const element = document.createElement("canvas");
  element.width = width;
  element.height = height;
  const context = element.getContext("2d");
  if (!context) throw new Error("2D canvas unavailable");
  return { element, context };
}

function finish(
  key: string,
  element: HTMLCanvasElement,
  options: { srgb?: boolean; repeat?: [number, number]; anisotropy?: number } = {},
): THREE.Texture {
  const texture = new THREE.CanvasTexture(element);
  texture.colorSpace = options.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  if (options.repeat) texture.repeat.set(...options.repeat);
  texture.anisotropy = options.anisotropy ?? 4;
  texture.userData.shared = true;
  cache.set(key, texture);
  return texture;
}

/** Deterministic noise, so the same texture is drawn on every load. */
function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Brushed metal, as a roughness map. Streaks run along U, which on a
 * cylinder is around the circumference: the lay a lathe leaves.
 */
export function brushedRoughness(): THREE.Texture {
  const key = "brushed";
  const hit = cache.get(key);
  if (hit) return hit;
  const { element, context } = canvas(256, 256);
  const rand = random(7);
  context.fillStyle = "rgb(118,118,118)";
  context.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i += 1) {
    const y = rand() * 256;
    const shade = 90 + rand() * 70;
    context.strokeStyle = `rgba(${shade},${shade},${shade},0.35)`;
    context.lineWidth = 0.6 + rand() * 1.2;
    context.beginPath();
    const x = rand() * 256;
    context.moveTo(x, y);
    context.lineTo(x + 40 + rand() * 180, y + (rand() - 0.5) * 0.8);
    context.stroke();
  }
  return finish(key, element, { repeat: [3, 1] });
}

/**
 * A stage plate face: concentric lathe rings, a grid of tapped mounting holes,
 * and a few larger line-of-sight ports. Real plates are drilled on a regular
 * pitch so hardware can be bolted anywhere; that grid is the single most
 * recognisable feature of a dilution refrigerator plate.
 *
 * Returns a colour map (multiplied over the material colour) and a matching
 * roughness map. Drawn per radius so the hole pitch is the same physical size
 * on every plate.
 */
export function plateFace(radius: number): { map: THREE.Texture; roughness: THREE.Texture } {
  const key = `plate-${radius.toFixed(3)}`;
  const mapHit = cache.get(`${key}-map`);
  const roughHit = cache.get(`${key}-rough`);
  if (mapHit && roughHit) return { map: mapHit, roughness: roughHit };

  const size = 1024;
  const centre = size / 2;
  const pxPerUnit = size / (radius * 2);
  const colour = canvas(size, size);
  const rough = canvas(size, size);
  const c = colour.context;
  const r = rough.context;

  c.fillStyle = "#f2f2f2";
  c.fillRect(0, 0, size, size);
  r.fillStyle = "rgb(96,96,96)";
  r.fillRect(0, 0, size, size);

  // Lathe rings: a fine, irregular modulation of brightness and roughness.
  const rand = random(Math.round(radius * 1000));
  for (let ring = 2; ring < centre; ring += 1.6 + rand() * 1.6) {
    const shade = 228 + rand() * 27;
    c.strokeStyle = `rgba(${shade},${shade},${shade},0.55)`;
    c.lineWidth = 1 + rand();
    c.beginPath();
    c.arc(centre, centre, ring, 0, Math.PI * 2);
    c.stroke();
    const rs = 80 + rand() * 40;
    r.strokeStyle = `rgba(${rs},${rs},${rs},0.6)`;
    r.lineWidth = 1 + rand();
    r.beginPath();
    r.arc(centre, centre, ring, 0, Math.PI * 2);
    r.stroke();
  }

  // Tapped-hole grid on a fixed physical pitch, kept off the outer bolt band.
  const pitch = 0.085 * pxPerUnit;
  const hole = Math.max(1.4, 0.009 * pxPerUnit);
  const limit = (radius * 0.86) * pxPerUnit;
  c.fillStyle = "rgba(40,30,18,0.78)";
  r.fillStyle = "rgb(210,210,210)";
  for (let y = -limit; y <= limit; y += pitch) {
    for (let x = -limit; x <= limit; x += pitch) {
      if (x * x + y * y > limit * limit) continue;
      c.beginPath();
      c.arc(centre + x, centre + y, hole, 0, Math.PI * 2);
      c.fill();
      r.beginPath();
      r.arc(centre + x, centre + y, hole, 0, Math.PI * 2);
      r.fill();
    }
  }

  // Line-of-sight ports and wiring feedthrough holes: larger, darker.
  const ports = 5;
  for (let i = 0; i < ports; i += 1) {
    const angle = (i / ports) * Math.PI * 2 + 0.6;
    const distance = radius * 0.5 * pxPerUnit;
    const px = centre + Math.cos(angle) * distance;
    const py = centre + Math.sin(angle) * distance;
    const pr = 0.045 * pxPerUnit;
    c.fillStyle = "rgba(35,26,16,0.9)";
    c.beginPath();
    c.arc(px, py, pr, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(255,255,255,0.5)";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(px, py, pr + 3, 0, Math.PI * 2);
    c.stroke();
  }

  // A faint engraved reference line, the kind machinists leave for alignment.
  c.strokeStyle = "rgba(60,45,25,0.35)";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(centre, centre - limit);
  c.lineTo(centre, centre - limit * 0.82);
  c.stroke();

  const map = finish(`${key}-map`, colour.element, { srgb: true, anisotropy: 8 });
  const roughness = finish(`${key}-rough`, rough.element, { anisotropy: 8 });
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  roughness.wrapS = roughness.wrapT = THREE.ClampToEdgeWrapping;
  return { map, roughness };
}

/**
 * A lab floor: large pale tiles with thin seams and a small per-tile tone
 * shift. Raised-floor tiles are 600 mm, which at 0.3 m per unit is two units.
 */
export function floorTiles(repeat: number): THREE.Texture {
  const key = `floor-${repeat}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const tiles = 4;
  const size = 1024;
  const step = size / tiles;
  const { element, context } = canvas(size, size);
  const rand = random(31);
  for (let y = 0; y < tiles; y += 1) {
    for (let x = 0; x < tiles; x += 1) {
      const tone = 236 + Math.round(rand() * 8);
      context.fillStyle = `rgb(${tone},${tone + 1},${tone + 4})`;
      context.fillRect(x * step, y * step, step, step);
      // Faint speckle, the terrazzo-like finish of anti-static tile.
      for (let i = 0; i < 260; i += 1) {
        const shade = 200 + rand() * 40;
        context.fillStyle = `rgba(${shade},${shade},${shade + 6},0.35)`;
        context.fillRect(x * step + rand() * step, y * step + rand() * step, 1.4, 1.4);
      }
    }
  }
  context.strokeStyle = "rgba(120,128,150,0.32)";
  context.lineWidth = 3;
  for (let i = 0; i <= tiles; i += 1) {
    context.beginPath();
    context.moveTo(i * step, 0);
    context.lineTo(i * step, size);
    context.stroke();
    context.beginPath();
    context.moveTo(0, i * step);
    context.lineTo(size, i * step);
    context.stroke();
  }
  return finish(key, element, { srgb: true, repeat: [repeat, repeat], anisotropy: 8 });
}

/** Perforated steel, for rack doors and side vents. A colour map. */
export function perforated(): THREE.Texture {
  const key = "perforated";
  const hit = cache.get(key);
  if (hit) return hit;
  const { element, context } = canvas(128, 128);
  context.fillStyle = "#e8e8e8";
  context.fillRect(0, 0, 128, 128);
  context.fillStyle = "#151515";
  const pitch = 16;
  for (let y = 0; y < 128; y += pitch) {
    for (let x = 0; x < 128; x += pitch) {
      const offset = (y / pitch) % 2 ? pitch / 2 : 0;
      context.beginPath();
      context.arc(x + offset + 4, y + 8, 4.2, 0, Math.PI * 2);
      context.fill();
    }
  }
  return finish(key, element, { srgb: true, repeat: [6, 14] });
}

/** Aluminium extrusion: the T-slot grooves that run the length of a frame member. */
export function extrusionSlots(): THREE.Texture {
  const key = "extrusion";
  const hit = cache.get(key);
  if (hit) return hit;
  const { element, context } = canvas(64, 64);
  context.fillStyle = "#f0f0f0";
  context.fillRect(0, 0, 64, 64);
  context.fillStyle = "#6a6e75";
  context.fillRect(26, 0, 12, 64);
  context.fillStyle = "#3a3d42";
  context.fillRect(29, 0, 6, 64);
  return finish(key, element, { srgb: true });
}

export type FaceKind = "instrument" | "server" | "switch" | "blank" | "patch" | "pdu";

/**
 * An instrument front panel, drawn at the panel's own aspect ratio so nothing
 * stretches. No brand marks: these stand for a class of instrument, and a logo
 * would claim a specific product.
 */
export function faceplate(kind: FaceKind, aspect: number, seed: number): THREE.Texture {
  const width = 512;
  const height = Math.max(32, Math.round(width / aspect));
  const key = `face-${kind}-${height}-${seed}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const { element, context: c } = canvas(width, height);
  const rand = random(seed * 97 + 13);

  const base = kind === "blank" ? "#1e2228" : kind === "server" ? "#2a2f37" : "#30363f";
  c.fillStyle = base;
  c.fillRect(0, 0, width, height);
  // Rack ears with mounting holes at each end.
  c.fillStyle = "#1a1d22";
  c.fillRect(0, 0, 18, height);
  c.fillRect(width - 18, 0, 18, height);
  c.fillStyle = "#08090b";
  for (const x of [9, width - 9]) {
    for (let y = 10; y < height; y += Math.max(22, height / 3)) {
      c.beginPath();
      c.arc(x, y, 3.2, 0, Math.PI * 2);
      c.fill();
    }
  }
  // Bevel highlight along the top edge.
  c.fillStyle = "rgba(255,255,255,0.12)";
  c.fillRect(18, 0, width - 36, 2);
  c.fillStyle = "rgba(0,0,0,0.35)";
  c.fillRect(18, height - 2, width - 36, 2);

  if (kind === "blank") {
    c.fillStyle = "rgba(0,0,0,0.5)";
    for (let x = 40; x < width - 40; x += 12) c.fillRect(x, height * 0.3, 5, height * 0.4);
  } else if (kind === "instrument") {
    // Display with a trace on it, softkeys, a rotary knob and channel outputs.
    const sw = width * 0.26;
    const sh = height * 0.62;
    const sx = 34;
    const sy = (height - sh) / 2;
    c.fillStyle = "#0c1a24";
    c.fillRect(sx, sy, sw, sh);
    c.strokeStyle = "#5ec5d6";
    c.lineWidth = 2;
    c.beginPath();
    for (let x = 0; x <= sw - 10; x += 2) {
      const t = x / (sw - 10);
      const envelope = Math.exp(-(((t - 0.5) / 0.18) ** 2));
      const y = sy + sh / 2 - Math.sin(t * 40 + seed) * envelope * sh * 0.32;
      if (x === 0) c.moveTo(sx + 5 + x, y);
      else c.lineTo(sx + 5 + x, y);
    }
    c.stroke();
    c.fillStyle = "rgba(94,197,214,0.5)";
    c.fillRect(sx + 6, sy + 5, sw * 0.4, 3);
    // Softkeys.
    c.fillStyle = "#4a525e";
    for (let i = 0; i < 4; i += 1) c.fillRect(sx + sw + 10, sy + i * (sh / 4) + 2, 18, sh / 4 - 5);
    // Knob.
    const kx = sx + sw + 62;
    const ky = height / 2;
    const kr = Math.min(height * 0.28, 22);
    c.fillStyle = "#15181d";
    c.beginPath();
    c.arc(kx, ky, kr, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#5b636f";
    c.lineWidth = 2;
    c.stroke();
    // Channel outputs: SMA bulkheads in a row, each with a label bar above.
    const channels = 4 + Math.floor(rand() * 5);
    const startX = kx + 46;
    const spanX = width - 30 - startX;
    for (let i = 0; i < channels; i += 1) {
      const x = startX + (i + 0.5) * (spanX / channels);
      c.fillStyle = "#c9b27a";
      c.beginPath();
      c.arc(x, height * 0.62, Math.min(7, height * 0.12), 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#1a1d22";
      c.beginPath();
      c.arc(x, height * 0.62, Math.min(3, height * 0.05), 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "rgba(220,226,236,0.55)";
      c.fillRect(x - 8, height * 0.3, 16, 2);
    }
  } else if (kind === "server") {
    // Drive bays and a status strip.
    const bays = 8;
    const bw = (width - 120) / bays;
    for (let i = 0; i < bays; i += 1) {
      const x = 30 + i * bw;
      c.fillStyle = "#1c2026";
      c.fillRect(x + 2, height * 0.18, bw - 4, height * 0.64);
      c.fillStyle = "#3b424c";
      c.fillRect(x + 4, height * 0.22, bw - 8, 3);
      c.fillStyle = i % 3 === 0 ? "#7fe3c0" : "#2d6d5a";
      c.fillRect(x + bw - 10, height * 0.7, 3, 3);
    }
    c.fillStyle = "rgba(0,0,0,0.55)";
    for (let x = width - 82; x < width - 26; x += 6) c.fillRect(x, height * 0.2, 3, height * 0.6);
  } else if (kind === "switch") {
    const ports = 24;
    const pw = (width - 80) / (ports / 2);
    for (let row = 0; row < 2; row += 1) {
      for (let i = 0; i < ports / 2; i += 1) {
        c.fillStyle = "#0b0d10";
        c.fillRect(30 + i * pw + 2, height * (0.18 + row * 0.38), pw - 5, height * 0.3);
        c.fillStyle = (i + row) % 4 ? "#7fe3c0" : "#e2c15f";
        c.fillRect(30 + i * pw + 3, height * (0.18 + row * 0.38) + 1, 2, 2);
      }
    }
  } else if (kind === "patch") {
    const ports = 24;
    const pw = (width - 60) / ports;
    for (let i = 0; i < ports; i += 1) {
      c.fillStyle = "#c9b27a";
      c.beginPath();
      c.arc(30 + (i + 0.5) * pw, height / 2, Math.min(5, height * 0.18), 0, Math.PI * 2);
      c.fill();
    }
  } else if (kind === "pdu") {
    for (let i = 0; i < 10; i += 1) {
      c.fillStyle = "#0e1013";
      c.fillRect(40 + i * 42, height * 0.25, 30, height * 0.5);
    }
    c.fillStyle = "#e2655f";
    c.fillRect(width - 60, height * 0.35, 10, height * 0.3);
  }

  return finish(key, element, { srgb: true });
}

/** A cabinet front with a mimic diagram, the way gas panels are labelled. */
export function gasPanelFace(): THREE.Texture {
  const key = "gas-panel";
  const hit = cache.get(key);
  if (hit) return hit;
  const { element, context: c } = canvas(512, 320);
  c.fillStyle = "#e7eaef";
  c.fillRect(0, 0, 512, 320);
  c.strokeStyle = "#2a63a8";
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(40, 60);
  c.lineTo(470, 60);
  c.lineTo(470, 260);
  c.lineTo(40, 260);
  c.closePath();
  c.moveTo(150, 60);
  c.lineTo(150, 260);
  c.moveTo(330, 60);
  c.lineTo(330, 260);
  c.moveTo(40, 160);
  c.lineTo(470, 160);
  c.stroke();
  // Valve symbols at the junctions: bow ties.
  c.fillStyle = "#0b0f2a";
  for (const [x, y] of [[150, 110], [330, 110], [150, 210], [330, 210], [240, 160], [400, 60], [90, 260]] as const) {
    c.beginPath();
    c.moveTo(x - 12, y - 9);
    c.lineTo(x + 12, y + 9);
    c.lineTo(x + 12, y - 9);
    c.lineTo(x - 12, y + 9);
    c.closePath();
    c.fill();
  }
  // Touchscreen.
  c.fillStyle = "#0c1a24";
  c.fillRect(196, 186, 120, 62);
  c.fillStyle = "#5ec5d6";
  c.fillRect(204, 196, 60, 4);
  c.fillRect(204, 206, 90, 4);
  c.fillRect(204, 216, 40, 4);
  return finish(key, element, { srgb: true });
}

/** Releases every cached texture. Full teardown only. */
export function disposeTextures() {
  for (const texture of cache.values()) texture.dispose();
  cache.clear();
}
