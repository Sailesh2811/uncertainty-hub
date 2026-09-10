import { describe, it, expect } from 'vitest'
import { CONCEPT_MAPS, STRAIT_SPECS } from './conceptMap.js'
import {
  buildAtlasLayout,
  columnsPerRow,
  ARC_GUTTER,
  COL_GAP,
  LABEL_OFFSET,
  ROW_H_MAX,
  ROW_H_MIN,
  ARC_BASE,
  STRAIT_CLEAR,
  FOOTER_H,
  FOOTER_GAP,
  PAD,
} from './atlasLayout.js'

/** Viewports the layout has to be correct at, not just the comfortable one. */
const SIZES = [
  [1920, 900],
  [1680, 820],
  [1440, 780],
  [1280, 700],
  [1180, 660],
  [1100, 900],
  [900, 1000],
  [760, 1100],
  [600, 1400],
  [420, 1600],
]

/** A lesson label's box, in the same pixels the layout returns. Height comes
 *  from the layout's own estimate for this width rather than a constant, so
 *  the check tracks what the figure will actually draw. */
const labelBox = (n, labelH) => ({
  id: n.id,
  left: n.labelX,
  right: n.labelX + n.labelMaxW,
  top: n.y - labelH / 2,
  bottom: n.y + labelH / 2,
})

const overlaps = (a, b) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

describe('atlas layout', () => {
  it('lays out every level, in curriculum order', () => {
    const l = buildAtlasLayout(1600, 820)
    expect(l.columns.map((c) => c.key)).toEqual(CONCEPT_MAPS.map((m) => m.track.key))
    expect(l.columns.reduce((n, c) => n + c.nodes.length, 0)).toBe(
      CONCEPT_MAPS.reduce((n, m) => n + m.nodes.length, 0)
    )
  })

  it('places every lesson exactly once, with a position', () => {
    const l = buildAtlasLayout(1600, 820)
    const ids = l.columns.flatMap((c) => c.nodes.map((n) => n.id))
    expect(new Set(ids).size).toBe(ids.length)
    for (const c of l.columns) {
      for (const n of c.nodes) {
        expect(Number.isFinite(n.x)).toBe(true)
        expect(Number.isFinite(n.y)).toBe(true)
        expect(n.y).toBeGreaterThan(0)
      }
    }
  })

  describe.each(SIZES)('at %ix%i', (w, h) => {
    const l = buildAtlasLayout(w, h)

    it('no two lesson labels overlap', () => {
      const boxes = l.columns.flatMap((c) => c.nodes.map((n) => labelBox(n, l.labelH)))
      const hits = []
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          if (overlaps(boxes[i], boxes[j])) hits.push(`${boxes[i].id} ↔ ${boxes[j].id}`)
        }
      }
      expect(hits).toEqual([])
    })

    it('no label crosses into the next column', () => {
      for (const c of l.columns) {
        const limit = c.colX + c.colW - COL_GAP
        for (const n of c.nodes) {
          expect(n.labelX + n.labelMaxW).toBeLessThanOrEqual(limit + 0.001)
          expect(n.labelX).toBeGreaterThanOrEqual(c.colX + ARC_GUTTER + LABEL_OFFSET - 0.001)
        }
      }
    })

    it('relation arcs stay in the gutter, clear of every label', () => {
      for (const c of l.columns) {
        for (const arc of c.arcs) {
          // Coordinates come in x/y pairs after the command letters; take the
          // xs only, or a y gets read as an x and the check is meaningless.
          const nums = arc.d.match(/-?\d+(?:\.\d+)?/g).map(Number)
          const xs = nums.filter((_, i) => i % 2 === 0)
          expect(xs.length).toBeGreaterThan(0)
          for (const x of xs) {
            // Never right of the spine: everything there is label text.
            expect(x).toBeLessThanOrEqual(c.spineX + 0.001)
            // Never left of the column, or it bleeds into the previous one.
            expect(x).toBeGreaterThanOrEqual(c.colX - 0.001)
          }
        }
      }
    })

    it('no crossing label lands on a level header', () => {
      // A crossing spans spine to spine, so its label centres over the gap
      // between two columns. Share the header band with it and that centre is
      // exactly where a column prints its own name, which is what it did.
      const heads = l.columns.map((c) => ({
        id: c.key,
        left: c.headerX,
        right: c.headerX + c.chipMaxW,
        top: c.headerY,
        bottom: c.headerY + 40,
      }))
      for (const s of l.straits) {
        const label = {
          id: s.id,
          left: s.labelX - s.labelMaxW / 2,
          right: s.labelX + s.labelMaxW / 2,
          top: s.labelY - l.labelH,
          bottom: s.labelY,
        }
        for (const head of heads) {
          expect(overlaps(label, head), `${s.id} over ${head.id}`).toBe(false)
        }
      }
    })

    it('rows are always taller than the labels they hold', () => {
      expect(l.rowH).toBeGreaterThan(l.labelH)
      expect(l.rowH).toBeGreaterThanOrEqual(l.rowMin)
    })

    it('rows never fall below the comfortable height', () => {
      // The label floor alone leaves consecutive 26px markers a few pixels
      // apart, which is what every wrapped layout used to collapse to. The
      // figure is allowed to grow downward instead.
      expect(l.rowH).toBeGreaterThanOrEqual(ROW_H_MIN)
    })

    it('no relation arc is drawn under a lesson marker', () => {
      // The marker is 26px across with a 4px hover ring, so it reaches 17px
      // left of the spine. An arc shallower than that runs through the very
      // circles it connects.
      for (const c of l.columns) {
        for (const arc of c.arcs) {
          const nums = arc.d.match(/-?\d+(?:\.\d+)?/g).map(Number)
          const xs = nums.filter((_, i) => i % 2 === 0)
          // The two endpoints sit on the spine; every control point must clear
          // the markers.
          const controls = xs.filter((x) => x < c.spineX - 0.001)
          expect(controls.length).toBeGreaterThan(0)
          for (const x of controls) {
            expect(c.spineX - x).toBeGreaterThanOrEqual(ARC_BASE - 0.001)
          }
        }
      }
    })

    it('keeps a crossing line clear of the headers below it', () => {
      for (const s of l.straits) {
        // Columns in different bands share an x, so match on the key the
        // strait's own id carries rather than on the spine position.
        const col = l.columns.find((c) => c.key === s.id.split('~')[0])
        expect(col.headerY - s.y).toBeGreaterThanOrEqual(STRAIT_CLEAR - 0.001)
      }
    })

    it('the spine spans its core down to its last lesson', () => {
      for (const c of l.columns) {
        expect(c.spineTop).toBeLessThanOrEqual(c.spineBottom)
        expect(c.spineTop).toBeCloseTo(c.core.y, 5)
        expect(c.spineBottom).toBeCloseTo(c.nodes[c.nodes.length - 1].y, 5)
        for (const n of c.nodes) expect(n.x).toBeCloseTo(c.spineX, 5)
      }
    })

    it('every column in a band ends on the same floor', () => {
      // The four levels are 5, 10, 5 and 6 lessons long. Let each column stop
      // at its own last lesson and the band is two thirds empty and lopsided,
      // which reads as a figure that failed to load.
      const byBand = new Map()
      for (const c of l.columns) {
        if (!byBand.has(c.band)) byBand.set(c.band, [])
        byBand.get(c.band).push(c)
      }
      for (const [band, cols] of byBand) {
        const floor = l.floors[band]
        expect(floor).toBeDefined()
        for (const c of cols) {
          expect(c.floorY).toBeCloseTo(floor.y, 5)
          expect(c.footY).toBeCloseTo(floor.y + FOOTER_GAP, 5)
          // No lesson may sit on or below the floor.
          for (const n of c.nodes) expect(n.y).toBeLessThan(floor.y)
        }
      }
    })

    it('runs a tail down to the floor from every column that stops short', () => {
      for (const c of l.columns) {
        if (c.spineTail) {
          expect(c.spineTail.y1).toBeCloseTo(c.spineBottom, 5)
          expect(c.spineTail.y2).toBeCloseTo(c.floorY, 5)
          expect(c.spineTail.y2).toBeGreaterThan(c.spineTail.y1)
        } else {
          expect(c.floorY - c.spineBottom).toBeLessThanOrEqual(1)
        }
      }
    })

    it('draws a floor only under the columns its band holds', () => {
      // A rule running the full width under a half-filled last band would
      // draw a baseline for columns that are not there.
      for (const floor of l.floors) {
        const inBand = l.columns.filter((c) => c.band === floor.band)
        expect(inBand.length).toBeGreaterThan(0)
        expect(floor.x2 - floor.x1).toBeCloseTo(l.colW * inBand.length, 5)
        for (const c of inBand) {
          expect(c.spineX).toBeGreaterThanOrEqual(floor.x1)
          expect(c.spineX).toBeLessThanOrEqual(floor.x2)
        }
      }
    })

    it('reserves room under the floor for the footer', () => {
      for (const c of l.columns) {
        expect(c.footY + FOOTER_H - FOOTER_GAP).toBeLessThanOrEqual(l.contentH + 0.001)
      }
    })

    it('everything sits inside the reported surface', () => {
      expect(l.height).toBeGreaterThanOrEqual(l.contentH)
      for (const c of l.columns) {
        expect(c.colX).toBeGreaterThanOrEqual(PAD.left - 0.001)
        expect(c.colX + c.colW).toBeLessThanOrEqual(w - PAD.right + 0.001)
        for (const n of c.nodes) expect(n.y).toBeLessThanOrEqual(l.height)
      }
    })
  })

  it('fits four across on a wide screen, and wraps on a narrow one', () => {
    expect(columnsPerRow(1600)).toBe(4)
    expect(columnsPerRow(900)).toBe(2)
    expect(columnsPerRow(500)).toBe(1)

    expect(buildAtlasLayout(1600, 820).bandCount).toBe(1)
    expect(buildAtlasLayout(900, 1000).bandCount).toBe(2)
    expect(buildAtlasLayout(500, 1400).bandCount).toBe(4)
  })

  it('draws a crossing only between levels sitting side by side', () => {
    const wide = buildAtlasLayout(1600, 820)
    expect(wide.straits).toHaveLength(STRAIT_SPECS.length)
    for (const s of wide.straits) {
      expect(s.x2).toBeGreaterThan(s.x1)
      expect(s.label).toBeTruthy()
    }

    // Stacked one per band, a crossing would have to run backwards across the
    // whole figure to reach the level below it, so none is drawn.
    expect(buildAtlasLayout(500, 1400).straits).toEqual([])
  })

  it('grows downward rather than sideways when it runs out of room', () => {
    const short = buildAtlasLayout(1600, 320)
    // Never wider than asked; the horizontal scrollbar is what this layout
    // exists to remove.
    expect(short.width).toBe(1600)
    expect(short.height).toBeGreaterThan(320)
    expect(short.rowH).toBe(short.rowMin)
  })

  it('spreads the rows out when the window is tall', () => {
    // 700px is already enough to reach ROW_H_MAX with one band, so the snug
    // case has to be genuinely short for the comparison to mean anything.
    const tall = buildAtlasLayout(1600, 1400)
    const snug = buildAtlasLayout(1600, 420)
    expect(snug.rowH).toBeLessThan(ROW_H_MAX)
    expect(tall.rowH).toBeGreaterThan(snug.rowH)
    expect(tall.rowH).toBeLessThanOrEqual(ROW_H_MAX)
  })
})
