import { CONCEPT_MAPS, ISLAND_SPECS, STRAIT_SPECS } from './conceptMap.js'

/**
 * The atlas layout — four level columns, laid out to fit a given box.
 *
 * ── Why this replaced the radial maps ──
 *
 * Every previous version of this figure drew each level as a core with its
 * lessons in orbit, and the orbits are what made the page unusable. A ring
 * spends its width on empty middle: to seat ten labels without collision the
 * ellipse has to be wider than the labels it holds, so four of them ran to a
 * canvas three times wider than any screen, and the reader met the curriculum
 * through a horizontal scrollbar — two thirds of it off-screen at all times,
 * with no way to see the course as one object. The ring also drew a boundary
 * around each level, which says the levels are four separate things; the one
 * claim the page most needs to make is that they are one sequence.
 *
 * A column says both better and costs no width: lessons stack downward, which
 * is the direction screens have to spare, and the four columns sit side by
 * side in curriculum order so left-to-right *is* the progression. Nothing is
 * enclosed, so nothing looks separate.
 *
 * ── The band ──
 *
 * `perRow` columns fit across, and the rest wrap onto further bands. On a wide
 * screen that is 4 across and one band, and the whole atlas is on one screen
 * with no scrolling in either axis. Narrow screens wrap to 2 or 1 and the page
 * grows downward, which is the axis a page is allowed to grow in.
 *
 * ── Why pixels, and why a pure function ──
 *
 * The curves have to be drawn in the same space as the labels or they will not
 * meet them, and the labels are HTML at fixed CSS sizes. So the caller measures
 * its box and passes it in, and everything comes back in that box's pixels at
 * 1:1 — no viewBox scaling to distort a stroke or shift an anchor. Being pure
 * also makes the thing that actually matters testable without a browser: that
 * no two labels overlap at any width the layout supports.
 */

/* ── The measurements ──
 * Every one of these is a CSS pixel and has to agree with Learn.css. They are
 * here rather than there because the curves are computed, not styled, and a
 * number that only CSS knows cannot be part of an arc's control point.
 */

/** Outer margin of the whole figure. */
export const PAD = { top: 18, right: 20, bottom: 22, left: 20 }

/** Clear band down the left of every column, reserved for its relation arcs.
 *  Arcs bow left out of the spine into this; nothing else is drawn in it, so
 *  an arc can never cross a label.
 *
 *  It is wider than the arcs strictly need because of where they *start*: the
 *  lesson marker is 26px across with a 4px hover ring, so it already reaches
 *  17px left of the spine, and an arc shallower than that runs underneath the
 *  markers instead of beside them. Every arc therefore starts clear of the
 *  markers (ARC_BASE) and the gutter has to hold the deepest one on top of
 *  that. At 46 the shallow arcs were drawn through the circles they connect,
 *  which read as clutter rather than as relations. */
export const ARC_GUTTER = 58

/** Where the shallowest arc bows out to, measured from the spine. Past the
 *  marker and its ring, so no arc is ever drawn under a lesson. */
export const ARC_BASE = 21

/** How much deeper each additional row of span puts an arc. Depth grows with
 *  span so arcs over the same stretch nest instead of tracing each other. */
export const ARC_STEP = 3.5

/** Space between one column's text and the next column's arc gutter. */
export const COL_GAP = 28

/** Marker centre to the start of its label. */
export const LABEL_OFFSET = 24

/** The crossings get a band of their own across the top of each row of
 *  columns. They cannot share the header band: a crossing spans from one
 *  column's spine to the next's, so its label centres over the middle of a
 *  column, which is exactly where that column's own header is printed. */
export const STRAIT_H = 58

/** Clearance kept between a crossing's line and the level headers under it.
 *  The line used to sit 8px above the header, close enough that the dashes
 *  read as an underline on the level's own name. */
export const STRAIT_CLEAR = 22

/** The level header block above each column's core. */
export const HEADER_H = 44

/* ── The floor, and what sits under it ──
 *
 * The four levels are 5, 10, 5 and 6 lessons long, so a band whose columns
 * simply stop at their last lesson is two thirds empty, and empty in a
 * lopsided way: a tall column, a short one, a tall one. That silhouette reads
 * as a figure that failed to load rather than as a level that is longer.
 *
 * So every column in a band ends on one baseline — the *floor*, drawn as a
 * hairline the width of the band, at the row the longest column in that band
 * finishes on. A column shorter than that runs a faded tail down to it, the
 * way a series shorter than its axis does. Below the floor each column gets
 * the same footer block, which is what turns the dead space into the thing
 * the page was missing: this level's progress, and the lesson to open next.
 */
export const FOOTER_H = 62

/** Gap between the floor hairline and the footer block under it. */
export const FOOTER_GAP = 12

/** The core node's block: bigger type, a caption and the level's count.
 *  The caption wraps to three lines in a narrow column, so this reserves the
 *  three-line case; at 66 the count line landed on the first lesson. */
export const CORE_H = 78

/* ── How tall a label actually is ──
 *
 * The row height's floor is whatever a label needs, and that depends on how
 * many lines the label wraps to, which depends on the column width. Fixing it
 * at the two-line worst case costs ~80px of figure height at four columns
 * across — where every one of the 26 titles in fact fits on one line — and
 * that 80px is the difference between the atlas fitting on a screen and not.
 *
 * So it is estimated instead. `CHAR_W` is a deliberately generous average
 * advance for the label's type; over-estimating widens labels, which can only
 * ever add a line and make rows taller, never overlap them. The estimate is
 * returned as `labelH` and the collision test measures against that rather
 * than a constant, so the two cannot drift.
 */
export const CHAR_W = 7.4
export const LINE_H = 17
/** The index ("01") and its gap, which the label does not get to use. */
export const NUM_W = 30
/** The marker is 26px, so no row is ever shorter than that. */
export const MARK_H = 26

export function estimateLabelHeight(labels, textW) {
  const avail = Math.max(60, textW - NUM_W)
  const lines = labels.reduce(
    (n, label) => Math.max(n, Math.ceil((label.length * CHAR_W) / avail)),
    1
  )
  // Capped at two: .cmap-chip-label line-clamps there, so a third line is
  // never drawn and reserving room for one would be wasted height.
  return Math.max(MARK_H, Math.min(2, lines) * LINE_H + 8)
}

/* ── One lesson row ──
 *
 * `ROW_GAP` is the clear space between one label's box and the next. `ROW_H_MIN`
 * is a second, independent floor: a row exactly as tall as its label leaves
 * consecutive 26px markers 6px apart, which is legible but reads as a crammed
 * list rather than a map, and it is what every wrapped or short-window layout
 * collapsed to. The height budget is a target, not a limit — where the rows
 * will not fit at the comfortable height the figure returns a taller box and
 * the page scrolls, which is the axis a page is allowed to grow in. */
export const ROW_GAP = 12
export const ROW_H_MIN = 46
export const ROW_H_MAX = 58

/** Space below a band before the next one starts. */
export const BAND_GAP = 34

/** Breakpoints for how many level columns sit across. */
export const PER_ROW_BREAKS = [
  { min: 1180, perRow: 4 },
  { min: 720, perRow: 2 },
  { min: 0, perRow: 1 },
]

export function columnsPerRow(width) {
  return PER_ROW_BREAKS.find((b) => width >= b.min)?.perRow ?? 1
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/**
 * Build the whole figure for a box of `width` x `height`.
 *
 * `height` is a target, not a limit: it sets the row height, and where the
 * content genuinely needs more room (a narrow screen that wrapped to one
 * column) the returned `height` is larger and the page scrolls vertically.
 */
export function buildAtlasLayout(width, height, options = {}) {
  const maps = options.maps ?? CONCEPT_MAPS
  const perRow = options.perRow ?? columnsPerRow(width)

  const innerW = Math.max(240, width - PAD.left - PAD.right)
  const colW = innerW / perRow
  const chipMaxW = Math.max(90, colW - ARC_GUTTER - LABEL_OFFSET - COL_GAP)

  const bandCount = Math.ceil(maps.length / perRow)

  /* Row height comes from the height budget, so a tall window spreads the
     lessons out instead of leaving a band of empty canvas under them.

     The rows that have to share that height are not simply the longest column:
     each band is as tall as its own longest column, and the bands stack. So
     the divisor is the sum of the per-band maxima, which for one band is the
     longest column and for four stacked bands is every column at once. */
  const bandRows = []
  maps.forEach((m, k) => {
    const band = Math.floor(k / perRow)
    bandRows[band] = Math.max(bandRows[band] ?? 0, m.nodes.length)
  })
  const totalRows = bandRows.reduce((a, b) => a + b, 0)
  // A band only reserves the crossing strip when it actually holds a crossing,
  // which a single-column band never does.
  const straitH = perRow > 1 ? STRAIT_H : 0
  const bandChrome = straitH + HEADER_H + CORE_H + FOOTER_H
  const chrome = PAD.top + PAD.bottom + bandCount * bandChrome + (bandCount - 1) * BAND_GAP

  // The floor comes from the labels at this width, not from a constant.
  const labelH = estimateLabelHeight(
    maps.flatMap((m) => m.nodes.map((n) => n.label)),
    chipMaxW
  )
  const rowMin = Math.max(ROW_H_MIN, labelH + ROW_GAP)
  const rowH = clamp((height - chrome) / (totalRows || 1), rowMin, Math.max(rowMin, ROW_H_MAX))

  const columns = []
  const bandHeights = []
  const bandFloors = []

  maps.forEach((map, k) => {
    const band = Math.floor(k / perRow)
    const slot = k % perRow
    const colX = PAD.left + colW * slot
    const spineX = colX + ARC_GUTTER

    const bandTop =
      PAD.top + bandHeights.slice(0, band).reduce((a, b) => a + b + BAND_GAP, 0)

    const headerY = bandTop + straitH
    const coreY = headerY + HEADER_H + CORE_H / 2
    const firstRowY = headerY + HEADER_H + CORE_H
    const rowY = (j) => firstRowY + rowH * (j + 0.5)
    // The band's floor, not this column's: shared by every column in the band
    // so all four end on one line whatever their length.
    const floorY = firstRowY + rowH * bandRows[band]

    const spec = ISLAND_SPECS[map.track.key]
    const nodes = map.nodes.map((n, j) => ({
      id: n.id,
      label: n.label,
      caption: n.caption,
      orbit: n.orbit,
      index: n.index,
      row: j,
      x: spineX,
      y: rowY(j),
      labelX: spineX + LABEL_OFFSET,
      labelMaxW: chipMaxW,
    }))

    const byId = new Map(nodes.map((n) => [n.id, n]))

    /* Relation arcs. Both ends are on the spine, so the arc has to leave it to
       be visible at all, and it leaves to the *left* — into the gutter set
       aside for exactly this — because everything to the right is label text.
       Depth grows with how many rows the arc spans, so arcs over the same
       stretch nest instead of tracing each other. */
    const arcs = map.edges
      .filter((e) => byId.has(e.from) && byId.has(e.to))
      .map((e) => {
        const a = byId.get(e.from)
        const b = byId.get(e.to)
        const span = Math.abs(a.row - b.row)
        const depth = Math.min(ARC_GUTTER - 8, ARC_BASE + span * ARC_STEP)
        const cx = spineX - depth
        return {
          id: e.id,
          from: e.from,
          to: e.to,
          label: e.label,
          // Two control points at the same x hold the arc out at its depth for
          // most of its run, so a long arc reads as a bracket rather than a
          // lens that is only away from the spine at one point.
          d: `M ${spineX} ${a.y} C ${cx} ${a.y} ${cx} ${b.y} ${spineX} ${b.y}`,
        }
      })

    const lastY = nodes.length ? nodes[nodes.length - 1].y : coreY
    // Measured off the band's row count, not this column's, so a short column
    // reserves the same height as its neighbours and the band is a rectangle.
    const columnH = straitH + HEADER_H + CORE_H + rowH * bandRows[band] + FOOTER_H

    bandHeights[band] = Math.max(bandHeights[band] ?? 0, columnH)
    bandFloors[band] = floorY

    columns.push({
      key: map.track.key,
      part: spec?.part,
      name: spec?.name,
      topic: map.track.topic,
      color: map.track.color,
      rgb: map.track.rgb,
      linkPrefix: map.track.linkPrefix,
      suffix: map.track.suffix || '',
      lessons: map.track.lessons,
      band,
      slot,
      colX,
      colW,
      chipMaxW,
      spineX,
      headerX: spineX,
      headerY,
      bandTop,
      core: { ...map.core, x: spineX, y: coreY, labelX: spineX + LABEL_OFFSET, labelMaxW: chipMaxW },
      // The trunk runs from the core marker to the last lesson marker, and the
      // markers sit on it rather than being ticked off it: one line through
      // every seat says "these belong to that" without drawing 10 more.
      spineTop: coreY,
      spineBottom: lastY,
      // The stretch from the last lesson down to the floor. Drawn faded and
      // dashed, so it terminates the column without claiming there is content
      // in it. Null when the column already reaches the floor.
      spineTail: floorY - lastY > 1 ? { y1: lastY, y2: floorY } : null,
      floorY,
      footY: floorY + FOOTER_GAP,
      nodes,
      arcs,
    })
  })

  /* The floor hairline, one per band, spanning only the columns that band
     actually holds — a rule running the full width under a half-filled last
     band would draw a baseline for columns that are not there. */
  const floors = bandFloors.map((y, band) => {
    const inBand = columns.filter((c) => c.band === band)
    return {
      band,
      y,
      x1: PAD.left,
      x2: PAD.left + colW * inBand.length,
    }
  })

  const byKey = new Map(columns.map((c) => [c.key, c]))

  /* The crossings, in the band reserved for them above the headers.
     Spine to spine, so the line visibly leaves one level and arrives at the
     next, and the label centres over the gap between two columns rather than
     over either one of them. Its width is the span itself, which is why this
     cannot live in the header band: there the same label centres on top of a
     column's own header text. */
  const straits = STRAIT_SPECS.filter(([a, b]) => byKey.has(a) && byKey.has(b))
    .map(([a, b, label]) => {
      const from = byKey.get(a)
      const to = byKey.get(b)
      // Only when the two levels sit side by side. Wrapped, the line would run
      // back across the whole figure to reach a column below-left of this one,
      // which draws a relationship nobody can follow.
      if (from.band !== to.band || to.slot !== from.slot + 1) return null
      const y = from.bandTop + straitH - STRAIT_CLEAR
      const x1 = from.spineX
      const x2 = to.spineX
      return {
        id: `${a}~${b}`,
        label,
        x1,
        x2,
        y,
        labelX: (x1 + x2) / 2,
        labelY: y,
        labelMaxW: Math.max(120, colW - COL_GAP * 2),
      }
    })
    .filter(Boolean)

  const contentH =
    PAD.top +
    bandHeights.reduce((a, b) => a + b, 0) +
    Math.max(0, bandHeights.length - 1) * BAND_GAP +
    PAD.bottom

  return {
    width,
    height: Math.max(height, contentH),
    contentH,
    perRow,
    bandCount,
    rowH,
    rowMin,
    labelH,
    colW,
    chipMaxW,
    columns,
    straits,
    floors,
  }
}
