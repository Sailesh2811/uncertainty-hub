import { describe, it, expect } from 'vitest'
import { ARCHIPELAGO } from './conceptMap.js'
import { pixelIsland, straitDots, clearPixelCache, GRID, CELL, BANDS, DOT } from './pixelMap.js'

/**
 * The rasteriser's job is to be a faithful quantisation of geometry declared
 * elsewhere, so everything here compares it against lib/conceptMap.js rather
 * than against a stored snapshot. A golden-image test would pin the art and
 * catch nothing about whether the art still describes the curriculum.
 *
 * The partition tests are the load-bearing ones. A topic whose territory came
 * out empty is a lesson with no ground under its label, which renders as a
 * caption floating in the sea and is exactly the failure the vector version's
 * clip path used to produce when a seat fell outside the coast.
 */

/** Every cell a fill path covers, as a Set of indices. */
function cellsOf(d) {
  const out = new Set()
  for (const m of d.matchAll(/M(\d+) (\d+)h(\d+)/g)) {
    const x = Number(m[1])
    const y = Number(m[2])
    const w = Number(m[3])
    for (let i = 0; i < w; i++) out.add(y * GRID + x + i)
  }
  return out
}

const islands = ARCHIPELAGO.islands
const straits = ARCHIPELAGO.straits

describe('pixelMap', () => {
  it('puts a whole number on every coordinate it emits', () => {
    // The point of rasterising: nothing sub-pixel survives, at any zoom, so
    // there is no soft edge left for a high-DPI screen to blur.
    for (const isle of islands) {
      const px = pixelIsland(isle.map)
      const paths = [px.land, px.coast, px.foam, px.islets, px.isletCoast,
        ...px.bands.map((b) => b.d), ...px.regions.map((r) => r.d)]
      for (const d of paths) {
        for (const n of d.match(/-?\d+(?:\.\d+)?/g) ?? []) {
          expect(Number.isInteger(Number(n))).toBe(true)
        }
      }
    }
  })

  it('stays inside the grid', () => {
    for (const isle of islands) {
      const px = pixelIsland(isle.map)
      for (const i of cellsOf(px.land)) {
        expect(i).toBeGreaterThanOrEqual(0)
        expect(i).toBeLessThan(GRID * GRID)
      }
    }
  })

  it('gives every island a substantial amount of land', () => {
    // A coastline that rasterised to a handful of cells would still draw, as
    // a few specks, and would still pass every other assertion here.
    for (const isle of islands) {
      const land = cellsOf(pixelIsland(isle.map).land)
      expect(land.size).toBeGreaterThan(GRID * GRID * 0.35)
      expect(land.size).toBeLessThan(GRID * GRID * 0.85)
    }
  })

  it('bands partition the land exactly', () => {
    for (const isle of islands) {
      const px = pixelIsland(isle.map)
      const land = cellsOf(px.land)
      const seen = new Set()
      for (const b of px.bands) {
        for (const i of cellsOf(b.d)) {
          expect(seen.has(i), `cell ${i} is in two bands`).toBe(false)
          seen.add(i)
          expect(land.has(i), `band cell ${i} is not land`).toBe(true)
        }
      }
      expect(seen.size).toBe(land.size)
    }
  })

  it('uses every band on every island', () => {
    // Terrain that came out all one height is a tuning regression, not a
    // crash, so it needs an assertion or it ships.
    for (const isle of islands) {
      const px = pixelIsland(isle.map)
      expect(px.bands.map((b) => b.name)).toEqual([...BANDS])
      for (const b of px.bands) {
        expect(cellsOf(b.d).size, `${isle.key} has no ${b.name}`).toBeGreaterThan(20)
      }
    }
  })

  it('territories partition the land exactly, one per topic plus the capital', () => {
    for (const isle of islands) {
      const px = pixelIsland(isle.map)
      const land = cellsOf(px.land)
      expect(px.regions).toHaveLength(isle.map.nodes.length + 1)
      expect(px.regions[0].kind).toBe('core')

      const seen = new Set()
      for (const r of px.regions) {
        for (const i of cellsOf(r.d)) {
          expect(seen.has(i), `cell ${i} is in two territories`).toBe(false)
          seen.add(i)
          expect(land.has(i), `territory cell ${i} is not land`).toBe(true)
        }
      }
      // Every scrap of land belongs to someone: an unclaimed cell is a hole in
      // the map that no topic answers for.
      expect(seen.size).toBe(land.size)
    }
  })

  it('gives every topic ground under its own label', () => {
    for (const isle of islands) {
      const px = pixelIsland(isle.map)
      for (const r of px.regions) {
        expect(r.cells, `${isle.key}/${r.id} has no territory`).toBeGreaterThan(30)
        // The seat is where the label prints. If it is not in the topic's own
        // cells the name sits on a neighbour's ground, which is worse than no
        // territory at all because it is legible and wrong.
        const cells = cellsOf(r.d)
        const sx = Math.floor(r.seat.x / CELL)
        const sy = Math.floor(r.seat.y / CELL)
        expect(cells.has(sy * GRID + sx), `${isle.key}/${r.id} seat is off its ground`).toBe(true)
      }
    }
  })

  it('draws foam in the sea, never on the land', () => {
    for (const isle of islands) {
      const px = pixelIsland(isle.map)
      const land = cellsOf(px.land)
      const foam = cellsOf(px.foam)
      expect(foam.size).toBeGreaterThan(20)
      for (const i of foam) expect(land.has(i)).toBe(false)
    }
  })

  it('keeps islets offshore, out of the land and out of every territory', () => {
    for (const isle of islands) {
      const px = pixelIsland(isle.map)
      const land = cellsOf(px.land)
      const rocks = cellsOf(px.islets)
      expect(rocks.size).toBeGreaterThan(3)

      const owned = new Set()
      for (const r of px.regions) for (const i of cellsOf(r.d)) owned.add(i)

      for (const i of rocks) {
        expect(land.has(i), 'an islet was counted as land').toBe(false)
        // The one that matters: a rock absorbed into a topic's ground would
        // say that topic reaches somewhere the reader cannot go.
        expect(owned.has(i), 'an islet joined a territory').toBe(false)
        // And it has to be genuinely offshore, or it reads as a peninsula.
        const x = i % GRID
        const y = (i / GRID) | 0
        let touches = false
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const j = (y + dy) * GRID + (x + dx)
            if (land.has(j)) touches = true
          }
        }
        expect(touches, 'an islet is touching the coast').toBe(false)
      }
    }
  })

  it('is deterministic across a cache clear', () => {
    // The islands are seeded from their track key, so a rebuild has to be
    // byte-identical: a coastline that reshuffled per session would move every
    // territory under every label.
    const before = islands.map((i) => pixelIsland(i.map))
    clearPixelCache()
    const after = islands.map((i) => pixelIsland(i.map))
    for (let i = 0; i < before.length; i++) {
      expect(after[i].land).toBe(before[i].land)
      expect(after[i].coast).toBe(before[i].coast)
      expect(after[i].regions.map((r) => r.d)).toEqual(before[i].regions.map((r) => r.d))
    }
  })

  it('memoises rather than rasterising per call', () => {
    clearPixelCache()
    const first = pixelIsland(islands[0].map)
    expect(pixelIsland(islands[0].map)).toBe(first)
  })
})

describe('straitDots', () => {
  it('lands the two ends on the coastlines the strait was built between', () => {
    // buildArchipelago puts a strait's endpoints on the coasts rather than at
    // the island centres. Snapping to the marker lattice may move a port by up
    // to half a cell, and no further: a port that drifted would say the
    // crossing arrives somewhere it does not.
    for (const strait of straits) {
      const dots = straitDots(strait)
      expect(dots[0].kind).toBe('port')
      expect(dots[dots.length - 1].kind).toBe('port')
      expect(Math.hypot(dots[0].x - strait.x1, dots[0].y - strait.y1)).toBeLessThanOrEqual(DOT)
      const last = dots[dots.length - 1]
      expect(Math.hypot(last.x - strait.x2, last.y - strait.y2)).toBeLessThanOrEqual(DOT)
    }
  })

  it('marks only the two ends as ports', () => {
    for (const strait of straits) {
      const dots = straitDots(strait)
      expect(dots.filter((d) => d.kind === 'port')).toHaveLength(2)
      expect(dots.length).toBeGreaterThan(4)
    }
  })

  it('spaces the markers by arc length, not by the bezier parameter', () => {
    // The failure this catches: stepping t in equal amounts bunches the markers
    // at the ends of a quadratic and stretches them across the middle. Even
    // spacing means the largest gap is close to the smallest.
    for (const strait of straits) {
      const dots = straitDots(strait)
      const gaps = []
      for (let i = 1; i < dots.length; i++) {
        gaps.push(Math.hypot(dots[i].x - dots[i - 1].x, dots[i].y - dots[i - 1].y))
      }
      const lo = Math.min(...gaps)
      const hi = Math.max(...gaps)
      // Lattice snapping alone moves a gap by up to one DOT either way, so the
      // tolerance is set by that rather than by the sampling.
      expect(hi - lo).toBeLessThanOrEqual(DOT * 1.5)
    }
  })

  it('snaps every marker to the marker lattice', () => {
    for (const strait of straits) {
      for (const dot of straitDots(strait)) {
        expect(dot.x % DOT).toBe(0)
        expect(dot.y % DOT).toBe(0)
      }
    }
  })

  it('is deterministic', () => {
    for (const strait of straits) {
      expect(straitDots(strait)).toEqual(straitDots(strait))
    }
  })
})
