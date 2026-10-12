import * as THREE from "three";

/**
 * Procedural surface textures.
 *
 * Every texture here is drawn once on a canvas at load, so there is still no
 * image to download. They exist because untextured PBR metal reads as a
 * plastic toy: what makes a real ion-trap lab look like one is the hardware
 * detail. The tapped-hole grid of an optical table, brushed steel, instrument
 * front panels, perforated rack doors, and the camera image of a row of ions
 * on the control screen.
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
 * A lab floor: large pale tiles with thin seams and a small per-tile tone
 * shift. Tiles are 600 mm, which at 0.4 m per unit is one and a half units.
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

/**
 * An optical table top: brushed stainless with M6 tapped holes on a 25 mm
 * pitch, the grid every optic in the lab is bolted to. Drawn as one tile of
 * eight by eight holes and repeated, so the pitch is the same on every table.
 */
export function opticalTableTop(): { map: THREE.Texture; roughness: THREE.Texture } {
  const key = "table-top";
  const mapHit = cache.get(`${key}-map`);
  const roughHit = cache.get(`${key}-rough`);
  if (mapHit && roughHit) return { map: mapHit, roughness: roughHit };
  const size = 512;
  const holes = 8;
  const pitch = size / holes;
  const colour = canvas(size, size);
  const rough = canvas(size, size);
  const c = colour.context;
  const r = rough.context;
  const rand = random(17);
  c.fillStyle = "#e9ebee";
  c.fillRect(0, 0, size, size);
  r.fillStyle = "rgb(92,92,92)";
  r.fillRect(0, 0, size, size);
  // Fine brushing along the table's length.
  for (let i = 0; i < 900; i += 1) {
    const y = rand() * size;
    const x = rand() * size;
    const length = 60 + rand() * 200;
    const shade = 214 + rand() * 30;
    c.strokeStyle = `rgba(${shade},${shade},${shade + 3},0.45)`;
    c.lineWidth = 0.6 + rand();
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + length, y);
    c.stroke();
    const rs = 70 + rand() * 50;
    r.strokeStyle = `rgba(${rs},${rs},${rs},0.4)`;
    r.beginPath();
    r.moveTo(x, y);
    r.lineTo(x + length, y);
    r.stroke();
  }
  for (let y = 0; y < holes; y += 1) {
    for (let x = 0; x < holes; x += 1) {
      const cx = (x + 0.5) * pitch;
      const cy = (y + 0.5) * pitch;
      c.fillStyle = "rgba(24,26,30,0.9)";
      c.beginPath();
      c.arc(cx, cy, pitch * 0.13, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "rgba(255,255,255,0.55)";
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(cx, cy, pitch * 0.17, 0, Math.PI * 2);
      c.stroke();
      r.fillStyle = "rgb(220,220,220)";
      r.beginPath();
      r.arc(cx, cy, pitch * 0.13, 0, Math.PI * 2);
      r.fill();
    }
  }
  return {
    map: finish(`${key}-map`, colour.element, { srgb: true, anisotropy: 8 }),
    roughness: finish(`${key}-rough`, rough.element, { anisotropy: 8 }),
  };
}

export type ScreenKind = "ions" | "code" | "scope";

/**
 * A monitor image. The control screen shows what the EMCCD camera sees: a
 * row of ions as bright spots on black, the picture every trapped-ion lab
 * has on a wall. The others are a pulse sequence and a live photon-count
 * trace.
 */
export function screenImage(kind: ScreenKind): THREE.Texture {
  const key = `screen-${kind}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const { element, context: c } = canvas(512, 300);
  const rand = random(kind.length * 31 + 5);
  c.fillStyle = "#0a0f16";
  c.fillRect(0, 0, 512, 300);
  // Window chrome.
  c.fillStyle = "#1b2430";
  c.fillRect(0, 0, 512, 22);
  c.fillStyle = "#5c6a7c";
  for (let i = 0; i < 4; i += 1) c.fillRect(10 + i * 54, 8, 40, 6);
  if (kind === "ions") {
    // EMCCD frame: ions as blurred spots over camera noise.
    c.fillStyle = "#04060a";
    c.fillRect(20, 40, 340, 240);
    for (let i = 0; i < 3000; i += 1) {
      const shade = 10 + rand() * 26;
      c.fillStyle = `rgb(${shade},${shade + 4},${shade + 10})`;
      c.fillRect(20 + rand() * 340, 40 + rand() * 240, 2, 2);
    }
    const ions = 7;
    for (let i = 0; i < ions; i += 1) {
      // Ions bunch toward the middle of a harmonic well.
      const u = (i - (ions - 1) / 2) / ((ions - 1) / 2);
      const x = 190 + Math.sign(u) * Math.pow(Math.abs(u), 0.82) * 140;
      const bright = i === 2 ? 0.3 : 1;
      const g = c.createRadialGradient(x, 160, 0, x, 160, 15);
      g.addColorStop(0, `rgba(190,170,255,${bright})`);
      g.addColorStop(0.35, `rgba(120,90,230,${0.7 * bright})`);
      g.addColorStop(1, "rgba(40,20,90,0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, 160, 15, 0, Math.PI * 2);
      c.fill();
    }
    // Counts per ion.
    c.fillStyle = "#7a6cf0";
    for (let i = 0; i < 7; i += 1) c.fillRect(380, 50 + i * 30, i === 2 ? 14 : 70 + rand() * 50, 14);
  } else if (kind === "code") {
    for (let line = 0; line < 14; line += 1) {
      const indent = (line % 4) * 18;
      c.fillStyle = line % 5 === 0 ? "#c792ea" : line % 3 === 0 ? "#7fd1c7" : "#c3ccd8";
      c.fillRect(24 + indent, 40 + line * 17, 60 + rand() * 220, 7);
    }
  } else {
    // Photon counts against time: bright and dark shots.
    c.strokeStyle = "#2b3a4c";
    c.lineWidth = 1;
    for (let x = 20; x < 500; x += 40) {
      c.beginPath();
      c.moveTo(x, 40);
      c.lineTo(x, 280);
      c.stroke();
    }
    c.strokeStyle = "#7fd1c7";
    c.lineWidth = 2;
    c.beginPath();
    for (let x = 20; x < 492; x += 3) {
      const bright = Math.floor(x / 60) % 2 === 0;
      const y = 250 - (bright ? 120 + rand() * 70 : rand() * 20);
      if (x === 20) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
  return finish(key, element, { srgb: true });
}

/**
 * A wavelength label for a laser head: a colour band and the wavelength, the
 * way heads are marked on a shared table, plus the emission warning lamp.
 */
export function laserLabel(text: string, colour: string): THREE.Texture {
  const key = `laser-label-${text}-${colour}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const { element, context: c } = canvas(256, 96);
  c.fillStyle = "#e9ecf1";
  c.fillRect(0, 0, 256, 96);
  c.fillStyle = colour;
  c.fillRect(0, 0, 256, 22);
  c.fillStyle = "#1a1f27";
  c.font = "700 40px 'Sofia Sans', sans-serif";
  c.textBaseline = "middle";
  c.fillText(text, 16, 60);
  c.fillStyle = "#e2655f";
  c.beginPath();
  c.arc(228, 60, 9, 0, Math.PI * 2);
  c.fill();
  return finish(key, element, { srgb: true });
}

/** Releases every cached texture. Full teardown only. */
export function disposeTextures() {
  for (const texture of cache.values()) texture.dispose();
  cache.clear();
}
