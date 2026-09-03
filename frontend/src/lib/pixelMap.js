import { ISLE_BOX, islandRing, islandPeak, islandRegions } from './conceptMap.js'

/**
 * The atlas, rasterised.
 *
 * The islands are declared in lib/conceptMap.js as smooth things: a closed
 * Catmull-Rom coastline and a convex Voronoi cell per topic. This module is
 * the only place that turns those into pixels, and it exists rather than a
 * CSS filter for three reasons.
 *
 *  - A filter cannot make pixel art. `image-rendering: pixelated` needs a
 *    raster to quantise, and the island is vector; feTurbulence roughens an
 *    edge but leaves it an anti-aliased curve at any zoom. The only way to get
 *    a coastline that steps is to decide, per cell, whether that cell is land.
 *  - Everything then snaps to one integer lattice. The SVG viewBox below is in
 *    *cell* units, so every emitted coordinate is a whole number and there is
 *    no sub-pixel edge left to soften at any device ratio. That is the fix for
 *    the blur, and it is structural rather than a rendering hint.
 *  - It deletes both feTurbulence filters. Those ran per island, and the
 *    displacement one re-ran on every frame the coastline changed size, which
 *    is what SETTLE_MS in Atlas.jsx was built to work around. A raster is
 *    computed once per island, memoised for the life of the tab, and emits
 *    static path strings.
 *
 * ── What is not re-derived here ──
 *
 * The territories are a rasterisation of the polygons `islandRegions` already
 * returns, tested cell by cell. They are not a second partition computed in
 * cell space. That matters: the contract in CLAUDE.md is that a topic's ground
 * derives from the node coordinates the map declares, so moving a node moves
 * its territory. Rasterising the declared cell keeps that true by
 * construction. The same goes for the coast, which is sampled from the very
 * spline `islandPath` draws.
 *
 * ── Elevation ──
 *
 * Bands are not erosion rings. Eroding a shape n times and colouring the
 * layers gives concentric contours, which read as a target rather than as
 * terrain — the same objection the vector version's comment raises about its
 * own contour rings. Here a cell's elevation is its distance from the sea
 * *biased toward the island's declared peak*, so the high ground sits where
 * `islandPeak` puts it and the bands run round it the way land does.
 */

/**
 * Cells across the island box, in each axis.
 *
 * 64 is a compromise between two failure modes and was picked by looking at
 * both. Coarser and the expanded island (about 1316px across the surface) has
 * cells over 20px, at which point a topic's territory is a dozen squares and
 * the coastline reads as a staircase rather than as a shore. Finer and the
 * collapsed island (about 420px) drops under 5px a cell, which is where the
 * quantisation stops being visible at all and the whole treatment is wasted.
 */
export const GRID = 64

/** One cell, in the island's own 0..ISLE_BOX units. */
export const CELL = ISLE_BOX / GRID

/** Elevation bands, low to high. The names are what the stylesheet paints. */
export const BANDS = ['shore', 'low', 'mid', 'high', 'peak']

/* ═══════════════════════════════════════════════════════════════════════
   NOISE
   ═══════════════════════════════════════════════════════════════════════ */

/** Integer hash to a [0,1) float. Deterministic per cell, per seed. */
function hash2(seed, x, y) {
  let h = (seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263)) >>> 0
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/**
 * Value noise: white noise on a coarse lattice, smoothly interpolated.
 *
 * Per-cell white noise would speckle a band edge into confetti. What a band
 * boundary wants is to wander over several cells at a time, so the lattice is
 * sampled at 1/`scale` and interpolated with a smoothstep between lattice
 * points.
 */
function valueNoise(seed, x, y, scale) {
  const fx = x / scale
  const fy = y / scale
  const x0 = Math.floor(fx)
  const y0 = Math.floor(fy)
  const tx = fx - x0
  const ty = fy - y0
  const sx = tx * tx * (3 - 2 * tx)
  const sy = ty * ty * (3 - 2 * ty)
  const n00 = hash2(seed, x0, y0)
  const n10 = hash2(seed, x0 + 1, y0)
  const n01 = hash2(seed, x0, y0 + 1)
  const n11 = hash2(seed, x0 + 1, y0 + 1)
  return (n00 * (1 - sx) + n10 * sx) * (1 - sy) + (n01 * (1 - sx) + n11 * sx) * sy
}

/**
 * The 4x4 ordered dither matrix, normalised to [0,1).
 *
 * Added to an elevation before it is thresholded, this is what turns a band
 * boundary into the cross-hatched gradient the look is named for: cells right
 * at a threshold alternate between the two bands on a fixed lattice rather
 * than picking one. Ordered rather than random because the pattern has to be
 * stable — a random dither re-rolled per render would crawl.
 */
const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
].map((row) => row.map((v) => v / 16))

const bayer = (x, y) => BAYER4[y & 3][x & 3]

/* ═══════════════════════════════════════════════════════════════════════
   GEOMETRY → GRID
   ═══════════════════════════════════════════════════════════════════════ */

/**
 * The coastline spline, sampled into a dense polygon.
 *
 * Deliberately re-derived from the same control-point formula `closedSpline`
 * uses rather than parsed back out of its path string: the two have to agree
 * about where the coast is, and agreeing by construction is cheaper to trust
 * than agreeing by a regex over `d`.
 */
function samplePolygon(ring, per = 10) {
  const n = ring.length
  const pts = []
  for (let i = 0; i < n; i++) {
    const p0 = ring[(i - 1 + n) % n]
    const p1 = ring[i]
    const p2 = ring[(i + 1) % n]
    const p3 = ring[(i + 2) % n]
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }
    for (let s = 0; s < per; s++) {
      const t = s / per
      const u = 1 - t
      pts.push({
        x: u * u * u * p1.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p2.x,
        y: u * u * u * p1.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p2.y,
      })
    }
  }
  return pts
}

/** Ray casting. Polygons here are closed and given as point lists. */
function inPolygon(poly, x, y) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const { x: xi, y: yi } = poly[i]
    const { x: xj, y: yj } = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/**
 * Distance from each land cell to the nearest sea cell, in cells.
 *
 * A multi-source BFS outward from the sea, which is O(cells) and gives the
 * exact 4-connected distance. The alternative, eroding the set n times and
 * counting, is the same answer computed n times over.
 */
function seaDistance(land) {
  const dist = new Int16Array(GRID * GRID).fill(-1)
  let frontier = []
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const i = y * GRID + x
      if (!land[i]) {
        dist[i] = 0
        frontier.push(i)
      }
    }
  }
  // A cell on the border of the box with land on it has no sea neighbour
  // outside to be measured from, so seed the border as sea-adjacent too.
  let d = 0
  while (frontier.length) {
    const next = []
    d += 1
    for (const i of frontier) {
      const x = i % GRID
      const y = (i / GRID) | 0
      for (const [nx, ny] of [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ]) {
        if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) continue
        const j = ny * GRID + nx
        if (dist[j] !== -1) continue
        dist[j] = d
        next.push(j)
      }
    }
    frontier = next
  }
  return dist
}

/* ═══════════════════════════════════════════════════════════════════════
   GRID → PATHS
   ═══════════════════════════════════════════════════════════════════════ */

/**
 * A set of cells as one fill path, merged into horizontal runs.
 *
 * One rect per cell would be up to 4096 nodes an island. Runs collapse a solid
 * band to a single subpath and typically cut the node count by an order of
 * magnitude, which is what keeps this cheap enough to hand straight to the
 * DOM instead of to a canvas.
 */
function runsPath(cells) {
  let d = ''
  for (let y = 0; y < GRID; y++) {
    let x = 0
    while (x < GRID) {
      if (!cells[y * GRID + x]) {
        x += 1
        continue
      }
      let w = 1
      while (x + w < GRID && cells[y * GRID + x + w]) w += 1
      d += `M${x} ${y}h${w}v1h${-w}Z`
      x += w
    }
  }
  return d
}

/**
 * The outline of a cell set, as the edges it does not share with itself.
 *
 * Emitted as unordered one-unit segments rather than traced into a loop. A
 * stroke does not care about winding, tracing an arbitrary cell set means
 * handling holes and diagonal pinches, and the segment count is small enough
 * that the saving would not pay for the bugs.
 */
function outlinePath(cells) {
  let d = ''
  const on = (x, y) => x >= 0 && y >= 0 && x < GRID && y < GRID && cells[y * GRID + x]
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      if (!cells[y * GRID + x]) continue
      if (!on(x, y - 1)) d += `M${x} ${y}h1`
      if (!on(x, y + 1)) d += `M${x} ${y + 1}h1`
      if (!on(x - 1, y)) d += `M${x} ${y}v1`
      if (!on(x + 1, y)) d += `M${x + 1} ${y}v1`
    }
  }
  return d
}

/* ═══════════════════════════════════════════════════════════════════════
   ONE ISLAND
   ═══════════════════════════════════════════════════════════════════════ */

const cache = new Map()

/**
 * Rasterise one island: its land, its elevation bands, its shoreline foam and
 * one cell set per territory.
 *
 * Memoised on the track key. The work is a few hundred thousand cheap
 * operations, which is nothing once but real if it ran per render, and the
 * result is immutable path strings.
 */
export function pixelIsland(map) {
  const key = map.track.key
  const cached = cache.get(key)
  if (cached) return cached

  const seed = key
  const ring = islandRing(seed)
  const peak = islandPeak(seed)
  const poly = samplePolygon(ring)

  const noiseSeed0 = (hash2(7, key.length, key.charCodeAt(0)) * 2 ** 30) | 0

  // ── Land ──
  const land = new Uint8Array(GRID * GRID)
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      // Cell centres, so a cell is land when its middle is inland. Testing a
      // corner instead biases the whole coast half a cell in one direction.
      const px = (x + 0.5) * CELL
      const py = (y + 0.5) * CELL
      if (inPolygon(poly, px, py)) land[y * GRID + x] = 1
    }
  }

  // ── Roughen the shoreline ──
  //
  // Tracing the spline exactly gives a coast whose every step is the same
  // clean staircase, which reads as a circle that has been quantised rather
  // than as a shore. This flips cells within one of the boundary, both ways,
  // so headlands and notches appear at the scale of a single cell.
  //
  // It is deliberately the only place the coast is allowed to disagree with
  // the declared geometry, and it is safe to do here because the disagreement
  // is bounded at one cell: conceptMap.test.js guarantees every seat clears
  // the coastline by several cells, so no amount of fraying can strand a
  // label offshore. Anything below reads the frayed set, so the bands, the
  // territories and the outline all agree about where the water is.
  {
    const before = land.slice()
    const at = (x, y) => (x < 0 || y < 0 || x >= GRID || y >= GRID ? 0 : before[y * GRID + x])
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const i = y * GRID + x
        const n = at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1)
        // Only cells on the boundary are eligible: an interior cell has four
        // land neighbours and a cell out at sea has none.
        if (n === 0 || n === 4) continue
        const v = valueNoise(noiseSeed0, x, y, 2.6)
        // Biased so erosion and deposition roughly cancel and the island keeps
        // its area. A one-sided threshold would shrink every coast.
        if (before[i] && v < 0.36) land[i] = 0
        else if (!before[i] && v > 0.74 && n >= 2) land[i] = 1
      }
    }
  }

  // ── Elevation ──
  const dist = seaDistance(land)
  const noiseSeed = (hash2(1, key.length, key.charCodeAt(0)) * 2 ** 30) | 0
  const peakX = peak.x / CELL
  const peakY = peak.y / CELL
  // Normalised against the box's half-diagonal, so the falloff does not depend
  // on where in the box the peak happens to sit.
  const span = Math.hypot(GRID, GRID) / 2

  // Height is mixed from two terms and then normalised against the island's
  // own range, rather than thresholded at absolute numbers. Absolute cut-offs
  // tie the banding to how big this particular island came out: the same
  // constants that give a fat island five bands give a thin one two, and the
  // four islands are deliberately not the same size.
  let lo = Infinity
  let hi = -Infinity
  const raw = new Float32Array(GRID * GRID)
  let maxSea = 1
  for (let i = 0; i < land.length; i++) if (land[i] && dist[i] > maxSea) maxSea = dist[i]

  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const i = y * GRID + x
      if (!land[i]) continue
      // Distance inland, plus a pull toward the declared peak so the high
      // ground is where islandPeak() puts it rather than wherever the island
      // happens to be widest. Squared, so the lift is local to the summit
      // instead of tilting the whole island toward it.
      const toPeak = Math.min(Math.hypot(x - peakX, y - peakY) / span, 1)
      const h = (dist[i] / maxSea) * 0.62 + (1 - toPeak) ** 2 * 0.38
      raw[i] = h
      if (h < lo) lo = h
      if (h > hi) hi = h
    }
  }

  const range = hi - lo || 1
  const band = new Int8Array(GRID * GRID).fill(-1)
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const i = y * GRID + x
      if (!land[i]) continue

      // Both perturbations are centred on zero so they wobble a boundary
      // without raising or lowering the island as a whole.
      const t =
        (raw[i] - lo) / range +
        (valueNoise(noiseSeed, x, y, 7) - 0.5) * 0.17 +
        (bayer(x, y) - 0.5) * 0.09

      // The shore is defined by adjacency rather than by height: it is the
      // band that has to line up with the coastline exactly, and a height
      // threshold would let it drift a cell inland wherever the ground rises
      // quickly. The second clause frays it so it is not a drawn outline.
      const shore = dist[i] <= 1 || (dist[i] <= 2 && valueNoise(noiseSeed + 5, x, y, 3) > 0.62)
      band[i] = shore ? 0 : Math.min(4, Math.max(1, 1 + Math.floor(t * 4)))
    }
  }

  // ── Foam: the sea cells that touch land ──
  // Drawn as its own band rather than as a stroke on the coast, because a
  // stroke sits *on* the boundary and a pixel shoreline has to sit beside it,
  // one whole cell out, or it is not made of pixels.
  const foam = new Uint8Array(GRID * GRID)
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const i = y * GRID + x
      if (land[i]) continue
      const touches =
        (x > 0 && land[i - 1]) ||
        (x < GRID - 1 && land[i + 1]) ||
        (y > 0 && land[i - GRID]) ||
        (y < GRID - 1 && land[i + GRID])
      // Broken rather than continuous: a solid one-cell ring reads as an
      // outline, and surf does not close.
      if (touches && valueNoise(noiseSeed + 11, x, y, 4) > 0.34) foam[i] = 1
    }
  }

  // ── Territories ──
  // A rasterisation of the polygons islandRegions() already declares, so the
  // ground still derives from the node coordinates the map declares and there
  // is no second partition to drift from the first.
  //
  // Ownership is resolved into one array before any path is emitted, which is
  // what makes the partition total and disjoint by construction rather than by
  // hope. Testing each region's polygon independently does neither: adjacent
  // Voronoi cells share an edge, and a cell centre landing on one is rejected
  // by the ray casting on *both* sides of it. That left six cells an island
  // owned by nobody, which is a hole in the map that no topic answers for.
  const declared = islandRegions(map)
  const owner = new Int8Array(GRID * GRID).fill(-1)

  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const i = y * GRID + x
      if (!land[i]) continue
      const px = (x + 0.5) * CELL
      const py = (y + 0.5) * CELL
      for (let r = 0; r < declared.length; r++) {
        if (inPolygon(declared[r].polygon, px, py)) {
          owner[i] = r
          break
        }
      }
      // A cell sitting exactly on a frontier goes to the nearest seat. It is
      // on the boundary either way, so the choice is a single cell wide and
      // the alternative is leaving it unpainted.
      if (owner[i] === -1) {
        let best = 0
        let bestD = Infinity
        for (let r = 0; r < declared.length; r++) {
          const d = (declared[r].seat.x - px) ** 2 + (declared[r].seat.y - py) ** 2
          if (d < bestD) {
            bestD = d
            best = r
          }
        }
        owner[i] = best
      }
    }
  }

  const regions = declared.map((region, r) => {
    const cells = new Uint8Array(GRID * GRID)
    let count = 0
    for (let i = 0; i < owner.length; i++) {
      if (owner[i] === r) {
        cells[i] = 1
        count += 1
      }
    }
    return {
      id: region.id,
      kind: region.kind,
      seat: region.seat,
      cells: count,
      d: runsPath(cells),
      // The frontier a territory shares with its neighbours, which is every
      // edge of it that is not also the coast. Drawn per territory so a lit
      // one can raise its own border without redrawing anyone else's.
      border: outlinePath(cells),
    }
  })

  const bandPaths = BANDS.map((name, level) => {
    const cells = new Uint8Array(GRID * GRID)
    for (let i = 0; i < band.length; i++) if (band[i] === level) cells[i] = 1
    return { name, level, d: runsPath(cells) }
  })

  // ── Islets ──
  //
  // A few rocks offshore. They are scenery: an island with a hard edge and
  // nothing around it reads as a shape on a background, and a couple of specks
  // in the water are what make the same drawing read as a coast.
  //
  // Kept out of `land` on purpose, so they take no elevation band and join no
  // territory. A disconnected rock absorbed into the nearest topic's ground
  // would say that topic reaches somewhere it does not, and the partition
  // tests would be asserting over land the reader cannot visit.
  const islets = new Uint8Array(GRID * GRID)
  {
    // A local stream rather than conceptMap's seededRandom, which is private
    // to that module: nothing here should reach into it for a rock.
    let s = (hash2(3, key.charCodeAt(0), key.length) * 2 ** 32) >>> 0
    const rand = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0
      return s / 4294967296
    }
    const occupied = (x, y) => {
      // Leave a clear ring of water, or a rock reads as a peninsula.
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) continue
          if (land[ny * GRID + nx]) return true
        }
      }
      return false
    }

    let placed = 0
    for (let attempt = 0; attempt < 240 && placed < 5; attempt++) {
      const x = 2 + Math.floor(rand() * (GRID - 4))
      const y = 2 + Math.floor(rand() * (GRID - 4))
      if (occupied(x, y) || islets[y * GRID + x]) continue
      // One to three cells, in an L or a pair rather than a single square: a
      // lone cell reads as dust on the screen.
      const shape = [[0, 0], [1, 0], [0, 1]].slice(0, 2 + Math.floor(rand() * 2))
      for (const [dx, dy] of shape) {
        const nx = x + dx
        const ny = y + dy
        if (nx < GRID && ny < GRID) islets[ny * GRID + nx] = 1
      }
      placed += 1
    }
  }

  const built = {
    key,
    grid: GRID,
    /** Every land cell, as one path. The island's silhouette. */
    land: runsPath(land),
    /** The stepped coastline, as unordered unit segments. */
    coast: outlinePath(land),
    /** Sea cells adjacent to land, broken up. */
    foam: runsPath(foam),
    /** Offshore rocks. Scenery, not land: no band and no territory. */
    islets: runsPath(islets),
    isletCoast: outlinePath(islets),
    bands: bandPaths,
    regions,
    peak: { x: peakX, y: peakY },
  }

  cache.set(key, built)
  return built
}

/** Test seam: drop the memo so a suite can rasterise deterministically. */
export function clearPixelCache() {
  cache.clear()
}

/* ═══════════════════════════════════════════════════════════════════════
   STRAITS
   ═══════════════════════════════════════════════════════════════════════ */

/** The size of one route marker, and the gap between two, in surface units. */
export const DOT = 10
const DOT_GAP = 30

/**
 * A strait as a line of route markers rather than as a drawn curve.
 *
 * The curve was the last smooth thing left on the surface once the islands
 * were rasterised, and a hairline bezier crossing a stepped coastline reads as
 * a different drawing laid over the map. It also said the wrong thing: a
 * continuous stroke is a road, and what a strait actually claims is weaker,
 * that you can get from this level to that one.
 *
 * Dots say the weaker thing. They are spaced along the curve by arc length
 * rather than by the bezier parameter, because a quadratic is traversed
 * unevenly: stepping `t` in equal amounts bunches the markers up at the ends
 * and stretches them across the middle, which reads as a mistake.
 *
 * The two ends are marked differently and named `port`. A route needs to land
 * somewhere in particular at each end, and the endpoints are the only two
 * markers whose position means anything: `buildArchipelago` puts them on the
 * coastlines, not at the island centres.
 */
export function straitDots(strait, { gap = DOT_GAP } = {}) {
  const at = (t) => {
    const u = 1 - t
    return {
      x: u * u * strait.x1 + 2 * u * t * strait.cx + t * t * strait.x2,
      y: u * u * strait.y1 + 2 * u * t * strait.cy + t * t * strait.y2,
    }
  }

  // Walk the curve finely once and keep the running length, so the spacing
  // below is measured along the path rather than through the chord.
  const FINE = 240
  const pts = []
  let total = 0
  let prev = at(0)
  pts.push({ ...prev, s: 0 })
  for (let i = 1; i <= FINE; i++) {
    const p = at(i / FINE)
    total += Math.hypot(p.x - prev.x, p.y - prev.y)
    pts.push({ ...p, s: total })
    prev = p
  }

  // A whole number of gaps, so the spacing is even and both ends land on a
  // marker instead of the last one falling short.
  const count = Math.max(2, Math.round(total / gap))
  const out = []
  let cursor = 0
  for (let i = 0; i <= count; i++) {
    const target = (i / count) * total
    while (cursor < pts.length - 1 && pts[cursor + 1].s < target) cursor += 1
    const p = pts[cursor]
    out.push({
      // Snapped to the marker lattice so a dot cannot straddle a half unit.
      x: Math.round(p.x / DOT) * DOT,
      y: Math.round(p.y / DOT) * DOT,
      kind: i === 0 || i === count ? 'port' : 'step',
    })
  }
  return out
}
