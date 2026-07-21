import * as THREE from 'three'

/**
 * Procedural surfaces for the cryostat figure.
 *
 * Everything here is drawn into a canvas at import time rather than downloaded:
 * the About page already ships three.js, and adding a megabyte of PBR maps to
 * buy some surface grain would be a bad trade. These are small (256–512 px),
 * generated once, and shared across every material in the scene.
 *
 * Three surfaces, because the machine has three kinds of finish:
 *   · micro   — isotropic grain, the default for fittings and tubing
 *   · brushed — concentric turning marks, for the machined plate faces
 *   · die     — lithography traces, for the processor itself
 */

// ── Value noise ──
// Deterministic hash rather than Math.random, so the grain is stable across
// reloads and identical between the normal map and the roughness map derived
// from the same field.
function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function valueNoise(x, y) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const a = hash2(xi, yi)
  const b = hash2(xi + 1, yi)
  const c = hash2(xi, yi + 1)
  const d = hash2(xi + 1, yi + 1)
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v
}

function fbm(x, y, octaves = 4) {
  let sum = 0
  let amp = 0.5
  let freq = 1
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(x * freq, y * freq) * amp
    amp *= 0.5
    freq *= 2
  }
  return sum
}

function field(size, fn) {
  const h = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) h[y * size + x] = fn(x, y)
  }
  return h
}

function canvas(size) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  return c
}

function finish(c, repeat) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat, repeat)
  t.anisotropy = 4
  return t
}

/** Height field → tangent-space normal map, by central difference. */
function toNormalMap(h, size, strength, repeat) {
  const c = canvas(size)
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(size, size)
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)]

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength
      const len = Math.hypot(dx, dy, 1)
      const i = (y * size + x) * 4
      img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255
      img.data[i + 1] = ((-dy / len) * 0.5 + 0.5) * 255
      img.data[i + 2] = (1 / len) * 0.5 * 255 + 127.5
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return finish(c, repeat)
}

/**
 * Height field → roughness map.
 *
 * Kept in a narrow band near 1.0 on purpose: three multiplies this map by the
 * material's own `roughness`, so a full 0–1 range would throw away the
 * per-material finish and make brass, steel and gold all read the same.
 */
function toRoughnessMap(h, size, lo, hi, repeat) {
  const c = canvas(size)
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(size, size)
  for (let i = 0; i < h.length; i++) {
    const v = (lo + (hi - lo) * h[i]) * 255
    const p = i * 4
    img.data[p] = v
    img.data[p + 1] = v
    img.data[p + 2] = v
    img.data[p + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  return finish(c, repeat)
}

/** The processor die: a lithography mask, drawn rather than noised. */
function drawDie(size) {
  const c = canvas(size)
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, size, size)

  // Ground-plane hatching — the meandering fill that covers most of a real chip.
  ctx.strokeStyle = '#2C2C2C'
  ctx.lineWidth = size / 256
  for (let i = 0; i < 40; i++) {
    const p = (i / 40) * size
    ctx.beginPath()
    ctx.moveTo(p, 0)
    ctx.lineTo(p, size)
    ctx.moveTo(0, p)
    ctx.lineTo(size, p)
    ctx.stroke()
  }

  // Coplanar waveguide feedlines running in from each edge.
  ctx.strokeStyle = '#C8C8C8'
  ctx.lineWidth = size / 90
  const cells = 4
  for (let i = 0; i < cells; i++) {
    for (let j = 0; j < cells; j++) {
      const x = ((i + 0.5) / cells) * size
      const y = ((j + 0.5) / cells) * size
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x, j < cells / 2 ? 0 : size)
      ctx.stroke()

      // Interdigitated capacitor pads at each qubit site.
      ctx.fillStyle = '#FFFFFF'
      const r = size / 26
      ctx.fillRect(x - r, y - r * 0.35, r * 2, r * 0.7)
      ctx.fillRect(x - r * 0.35, y - r, r * 0.7, r * 2)
      ctx.fillStyle = '#8A8A8A'
      ctx.fillRect(x - r * 1.5, y - r * 1.5, r * 3, size / 300 + 1)
    }
  }

  // Two views of the same canvas. The emissive map is colour and must be
  // tagged sRGB; the roughness map is a linear material property and would be
  // gamma-skewed if it shared that tag.
  const emissive = new THREE.CanvasTexture(c)
  emissive.colorSpace = THREE.SRGBColorSpace
  emissive.wrapS = THREE.ClampToEdgeWrapping
  emissive.wrapT = THREE.ClampToEdgeWrapping
  emissive.anisotropy = 4

  const linear = new THREE.CanvasTexture(c)
  linear.colorSpace = THREE.NoColorSpace
  linear.wrapS = THREE.ClampToEdgeWrapping
  linear.wrapT = THREE.ClampToEdgeWrapping
  linear.anisotropy = 4

  return { emissive, linear }
}

// ── Build ──
// Guarded so importing this module outside a browser (a test runner, a build
// step that walks the graph) degrades to no maps rather than throwing.
function build() {
  if (typeof document === 'undefined') {
    return { micro: null, microFine: null, brushed: null, die: null }
  }

  const S = 256

  // Isotropic fine grain — machined and bead-blasted fittings.
  const microH = field(S, (x, y) => fbm((x / S) * 26, (y / S) * 26, 4))

  // Concentric turning marks. Built in polar coordinates so the variation runs
  // almost entirely along the radius: on a cylinder cap, whose UVs are a disc,
  // that lands as rings cut by a lathe rather than as blotches.
  const brushedH = field(S, (x, y) => {
    const dx = x - S / 2
    const dy = y - S / 2
    const r = Math.hypot(dx, dy)
    const a = Math.atan2(dy, dx)
    return fbm(r * 0.42, a * 9, 3) * 0.75 + fbm((x / S) * 40, (y / S) * 40, 2) * 0.25
  })

  // Two densities of the same grain. A single `repeat` applied to everything
  // from a 0.02 bolt to a 2.0 plate gives wildly inconsistent texel density —
  // invisible grain on the plates, boulders on the fasteners. Large surfaces
  // take `micro`; the instanced hardware takes `microFine`.
  return {
    micro: {
      normalMap: toNormalMap(microH, S, 5.5, 4),
      roughnessMap: toRoughnessMap(microH, S, 0.72, 1.0, 4),
    },
    microFine: {
      normalMap: toNormalMap(microH, S, 5.5, 22),
      roughnessMap: toRoughnessMap(microH, S, 0.72, 1.0, 22),
    },
    brushed: {
      normalMap: toNormalMap(brushedH, S, 4.5, 1),
      roughnessMap: toRoughnessMap(brushedH, S, 0.78, 1.0, 1),
    },
    die: drawDie(512),
  }
}

export const TEXTURES = build()
