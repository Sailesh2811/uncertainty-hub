import { describe, it, expect } from 'vitest'
import { TRACKS } from './lessons.js'
import {
  MAP_SPECS,
  ORBIT_RADII,
  CONCEPT_MAPS,
  MAP_W,
  MAP_H,
  CENTRE,
  buildMap,
  ARCHIPELAGO,
  ISLAND_SPECS,
  ISLAND_EXPANDED,
  STRAIT_SPECS,
  ISLE_BOX,
  islandPath,
  islandPeak,
  islandRing,
  ISLE_POINTS,
  voronoiCells,
  CORE_WEIGHT,
} from './conceptMap.js'

/**
 * The maps are hand-authored coordinates keyed by lesson id, which is exactly
 * the shape of data that rots without anyone noticing: rename a lesson in
 * lib/lessons.js and its node quietly stops being drawn, because buildMap
 * filters unknown ids rather than throwing. Every check below is for something
 * whose only other symptom is a figure that looks fine and is missing a topic.
 */

describe('concept map data', () => {
  it('has a map for every track, and no maps for tracks that do not exist', () => {
    expect(Object.keys(MAP_SPECS).sort()).toEqual(TRACKS.map((t) => t.key).sort())
  })

  for (const track of TRACKS) {
    describe(track.key, () => {
      const spec = MAP_SPECS[track.key]
      const map = buildMap(track.key)
      const lessonIds = track.lessons.map((l) => l.id)

      it('places every lesson in the track, and nothing else', () => {
        // Both directions: a lesson with no node would be unreachable now that
        // the map is the only navigation, and a node with no lesson is a
        // rename that silently dropped a topic off the figure.
        expect(Object.keys(spec.nodes).sort()).toEqual([...lessonIds].sort())
        expect(map.nodes).toHaveLength(track.lessons.length)
      })

      it('numbers nodes in curriculum order', () => {
        expect(map.nodes.map((n) => n.id)).toEqual(lessonIds)
        map.nodes.forEach((node, i) => expect(node.index).toBe(i))
      })

      it('gives every node a caption and a legal orbit', () => {
        for (const node of map.nodes) {
          expect(node.caption.length).toBeGreaterThan(20)
          expect(Object.keys(ORBIT_RADII)).toContain(node.orbit)
        }
      })

      it('never puts two nodes in the same place', () => {
        const seats = map.nodes.map((n) => `${spec.nodes[n.id].angle}@${n.orbit}`)
        expect(new Set(seats).size).toBe(seats.length)
      })

      it('lands every node on the ellipse its orbit declares', () => {
        for (const node of map.nodes) {
          const { rx, ry } = ORBIT_RADII[node.orbit]
          const dx = (node.x - CENTRE.x) / (rx * MAP_W)
          const dy = (node.y - CENTRE.y) / (ry * MAP_H)
          // The drawn ring and the node positions come from these same radii,
          // so a node off its ellipse means the ring misses it visibly.
          expect(Math.hypot(dx, dy)).toBeCloseTo(1, 10)
        }
      })

      it('keeps every node inside the drawing surface', () => {
        for (const node of map.nodes) {
          expect(node.x).toBeGreaterThan(0)
          expect(node.x).toBeLessThan(MAP_W)
          expect(node.y).toBeGreaterThan(0)
          expect(node.y).toBeLessThan(MAP_H)
        }
      })

      it('draws a spoke for exactly the inner-orbit nodes', () => {
        // The layout rule the page states in its key: inner ring means "about
        // the core", and spokes are what say so. Derived rather than authored,
        // so this pins the derivation.
        const inner = map.nodes.filter((n) => n.orbit === 'inner').map((n) => n.id)
        expect(map.spokes.map((s) => s.to).sort()).toEqual([...inner].sort())
        expect(inner.length).toBeGreaterThan(0)
      })

      it('only relates topics that are on this map', () => {
        for (const [a, b] of spec.relations) {
          expect(lessonIds).toContain(a)
          expect(lessonIds).toContain(b)
          expect(a).not.toBe(b)
        }
        expect(map.edges).toHaveLength(spec.relations.length)
      })

      it('says what every relation means, once', () => {
        for (const [, , label] of spec.relations) {
          expect(typeof label).toBe('string')
          // An unlabelled edge asserts a relationship without saying which,
          // which is the one thing the figure exists to avoid.
          expect(label.trim().length).toBeGreaterThan(8)
        }

        const pairs = spec.relations.map(([a, b]) => [a, b].sort().join('--'))
        expect(new Set(pairs).size).toBe(pairs.length)
      })

      it('leaves no topic stranded', () => {
        // A node with neither a spoke nor an edge is a topic the map claims is
        // part of the level while showing no reason it belongs there.
        for (const node of map.nodes) {
          const linked =
            node.orbit === 'inner' ||
            spec.relations.some(([a, b]) => a === node.id || b === node.id)
          expect(linked, `${node.id} has no connection`).toBe(true)
        }
      })

      it('carries the editorial matter the page renders beside it', () => {
        expect(map.core.label.length).toBeGreaterThan(0)
        expect(map.core.caption.length).toBeGreaterThan(20)
        expect(map.scope.length).toBeGreaterThan(80)
        expect(map.prereq.length).toBeGreaterThan(10)
      })
    })
  }

  it('exposes the maps in curriculum order', () => {
    expect(CONCEPT_MAPS.map((m) => m.track.key)).toEqual(TRACKS.map((t) => t.key))
  })

  it('returns null for a track with no map rather than throwing', () => {
    expect(buildMap('nonexistent')).toBeNull()
  })

  it('bows every chord toward the centre', () => {
    for (const map of CONCEPT_MAPS) {
      for (const edge of map.edges) {
        // The control point is what stops two edges between neighbouring
        // nodes from lying on top of the ring itself. Pulled the wrong way it
        // would bow outward, through the labels.
        const mid = { x: (edge.x1 + edge.x2) / 2, y: (edge.y1 + edge.y2) / 2 }
        const ctrlToCentre = Math.hypot(edge.cx - CENTRE.x, edge.cy - CENTRE.y)
        const midToCentre = Math.hypot(mid.x - CENTRE.x, mid.y - CENTRE.y)
        expect(ctrlToCentre).toBeLessThanOrEqual(midToCentre + 1e-9)
      }
    }
  })

  it('starts every spoke outside the core, not at the centre', () => {
    for (const map of CONCEPT_MAPS) {
      for (const spoke of map.spokes) {
        // A spoke drawn from the true centre strikes through the core's own
        // label and caption.
        const gap = Math.hypot(spoke.x1 - CENTRE.x, spoke.y1 - CENTRE.y)
        const reach = Math.hypot(spoke.x2 - CENTRE.x, spoke.y2 - CENTRE.y)
        expect(gap).toBeGreaterThan(0)
        expect(gap).toBeLessThan(reach)
      }
    }
  })

})

/**
 * The archipelago is the containing view: four islands on the surface the
 * maps are drawn on. Everything below is for something whose only other
 * symptom is a figure that looks plausible — two islands overlapping into one
 * landmass, a level with no way in, a coastline that reshuffles on reload.
 */
describe('the archipelago', () => {
  const { islands, straits } = ARCHIPELAGO

  it('gives every level an island, and invents none', () => {
    expect(islands.map((i) => i.key)).toEqual(TRACKS.map((t) => t.key))
    expect(Object.keys(ISLAND_SPECS).sort()).toEqual(TRACKS.map((t) => t.key).sort())
  })

  it('hands each island the map it expands into', () => {
    for (const isle of islands) {
      expect(isle.map).toBe(CONCEPT_MAPS.find((m) => m.track.key === isle.key))
      expect(isle.part).toMatch(/^[1-9]$/)
      expect(isle.name.length).toBeGreaterThan(0)
    }
    // Level numbers are the reading order, and the readout prints them.
    expect(islands.map((i) => i.part)).toEqual(['1', '2', '3', '4'])
  })

  it('keeps every island inside the surface', () => {
    for (const isle of islands) {
      const { x, y, w, h } = isle.box
      expect(x - w / 2).toBeGreaterThanOrEqual(0)
      expect(x + w / 2).toBeLessThanOrEqual(1)
      expect(y - h / 2).toBeGreaterThanOrEqual(0)
      expect(y + h / 2).toBeLessThanOrEqual(1)
    }
  })

  it('never lets two islands touch', () => {
    // Two boxes that overlap read as one landmass, which is the one thing the
    // figure exists to deny: the levels are four places, not a gradient.
    const gap = 0.02
    for (let i = 0; i < islands.length; i++) {
      for (let j = i + 1; j < islands.length; j++) {
        const a = islands[i].box
        const b = islands[j].box
        const apartX = Math.abs(a.x - b.x) >= (a.w + b.w) / 2 + gap
        const apartY = Math.abs(a.y - b.y) >= (a.h + b.h) / 2 + gap
        expect(apartX || apartY, `${islands[i].key} overlaps ${islands[j].key}`).toBe(true)
      }
    }
  })

  it('puts the island centre in the same space as the map centre', () => {
    // The expansion grows the island's box into ISLAND_EXPANDED, whose centre
    // has to be the point the orbits are drawn around, or the coastline
    // arrives off-centre under a ring that is not.
    expect(ISLAND_EXPANDED.x * MAP_W).toBeCloseTo(CENTRE.x, 6)
    expect(ISLAND_EXPANDED.y * MAP_H).toBeCloseTo(CENTRE.y, 6)
    for (const isle of islands) {
      expect(isle.cx).toBeCloseTo(isle.box.x * MAP_W, 6)
      expect(isle.cy).toBeCloseTo(isle.box.y * MAP_H, 6)
    }
  })

  it('expands wide enough to sit under the outer orbit', () => {
    const { rx, ry } = ORBIT_RADII.outer
    expect(ISLAND_EXPANDED.w / 2).toBeGreaterThan(rx)
    expect(ISLAND_EXPANDED.h / 2).toBeGreaterThan(ry)
    expect(ISLAND_EXPANDED.w).toBeLessThanOrEqual(1)
    expect(ISLAND_EXPANDED.h).toBeLessThanOrEqual(1)
  })

  it('draws a coastline that is closed, smooth and stable', () => {
    for (const isle of islands) {
      expect(isle.path.startsWith('M ')).toBe(true)
      expect(isle.path.endsWith(' Z')).toBe(true)
      // Beziers, not line segments: a polygon reads as a gem, not as land.
      expect(isle.path).toContain(' C ')
      expect(isle.path).not.toMatch(/ L /)
      // Seeded, so a reload does not redraw the map the reader is learning.
      expect(islandPath(isle.key)).toBe(isle.path)
    }
    // And distinct, or four islands are one shape stamped four times.
    expect(new Set(islands.map((i) => i.path)).size).toBe(islands.length)
  })

  it('keeps every coastline inside its own box', () => {
    for (const isle of islands) {
      const coords = isle.path.match(/-?\d+(\.\d+)?/g).map(Number)
      for (const n of coords) {
        expect(n).toBeGreaterThanOrEqual(0)
        expect(n).toBeLessThanOrEqual(ISLE_BOX)
      }
    }
  })

  it('connects consecutive levels only, and says what each crossing buys', () => {
    const order = TRACKS.map((t) => t.key)
    expect(straits).toHaveLength(order.length - 1)
    straits.forEach((strait, i) => {
      expect(strait.from).toBe(order[i])
      expect(strait.to).toBe(order[i + 1])
      // An unlabelled line asserts a relationship without saying which, which
      // is the same rule the chords inside a map are held to.
      expect(strait.label.trim().length).toBeGreaterThan(20)
    })
    expect(new Set(STRAIT_SPECS.map((s) => s.slice(0, 2).join('~'))).size).toBe(STRAIT_SPECS.length)
  })

  it('bows every strait away from the centre', () => {
    // The opposite curvature to a chord inside a map, on purpose: a strait
    // bowed inward would run under whichever island sits opposite, and the two
    // curvatures also stop the two kinds of line reading as one claim.
    for (const strait of straits) {
      const mid = { x: (strait.x1 + strait.x2) / 2, y: (strait.y1 + strait.y2) / 2 }
      const ctrl = Math.hypot(strait.cx - MAP_W / 2, strait.cy - MAP_H / 2)
      const midDist = Math.hypot(mid.x - MAP_W / 2, mid.y - MAP_H / 2)
      expect(ctrl).toBeGreaterThanOrEqual(midDist - 1e-9)
    }
  })

  it('runs every strait coast to coast, not centre to centre', () => {
    // Drawn to the centres, the line shows through the translucent land as a
    // spoke into the middle of an island, which says the crossing arrives
    // somewhere in particular when all it means is that it arrives.
    const byKey = new Map(islands.map((i) => [i.key, i]))
    for (const strait of straits) {
      const from = byKey.get(strait.from)
      const to = byKey.get(strait.to)
      const start = Math.hypot(strait.x1 - from.cx, strait.y1 - from.cy)
      const end = Math.hypot(strait.x2 - to.cx, strait.y2 - to.cy)
      expect(start).toBeGreaterThan(0)
      expect(end).toBeGreaterThan(0)

      // Both ends pull *toward* the other island, and neither overshoots it.
      const span = Math.hypot(to.cx - from.cx, to.cy - from.cy)
      expect(start + end).toBeLessThan(span)
      expect(Math.hypot(strait.x1 - to.cx, strait.y1 - to.cy)).toBeLessThan(span)
      expect(Math.hypot(strait.x2 - from.cx, strait.y2 - from.cy)).toBeLessThan(span)
    }
  })

  it('keeps every peak stable, and off the centre of its own box', () => {
    for (const isle of islands) {
      expect(islandPeak(isle.key)).toEqual(isle.peak)
      // Concentric rings read as a target; terrain does not nest that way.
      const off = Math.hypot(isle.peak.x - ISLE_BOX / 2, isle.peak.y - ISLE_BOX / 2)
      expect(off).toBeGreaterThan(1)
      expect(off).toBeLessThan(ISLE_BOX * 0.32)
    }
  })
})

/**
 * An open island is partitioned into territories: the core holds the middle
 * and every topic holds the ground around its own coordinate. The partition
 * is derived from the map's node coordinates rather than authored, so what
 * follows pins the derivation — a region drawn around the wrong seat, or a
 * capital smaller than the label printed on it, looks like a design choice
 * rather than a bug.
 */
describe('island territories', () => {
  const polygonArea = (poly) => {
    let a = 0
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i]
      const q = poly[(i + 1) % poly.length]
      a += p.x * q.y - q.x * p.y
    }
    return Math.abs(a / 2)
  }

  const contains = (poly, pt) => {
    // Convex cells only, which is what a Voronoi cell is: the point is inside
    // when it stays on the same side of every edge.
    let sign = 0
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i]
      const q = poly[(i + 1) % poly.length]
      const cross = (q.x - p.x) * (pt.y - p.y) - (q.y - p.y) * (pt.x - p.x)
      if (Math.abs(cross) < 1e-6) continue
      const s = Math.sign(cross)
      if (sign === 0) sign = s
      else if (s !== sign) return false
    }
    return true
  }

  for (const isle of ARCHIPELAGO.islands) {
    describe(isle.key, () => {
      const [core, ...topics] = isle.regions

      it('gives the core one region and every topic exactly one more', () => {
        expect(isle.regions).toHaveLength(isle.map.nodes.length + 1)
        expect(core.id).toBe('core')
        expect(core.kind).toBe('core')
        expect(topics.map((r) => r.id)).toEqual(isle.map.nodes.map((n) => n.id))
        expect(topics.every((r) => r.kind === 'topic')).toBe(true)
      })

      it('seats every region on the coordinate its topic already had', () => {
        // The territory has no layout of its own. Move a node in MAP_SPECS and
        // its ground moves with it, which is the whole reason the partition is
        // derived rather than drawn.
        isle.map.nodes.forEach((node, i) => {
          const seat = topics[i].seat
          const expected = {
            x: ((node.x / MAP_W - (ISLAND_EXPANDED.x - ISLAND_EXPANDED.w / 2)) /
              ISLAND_EXPANDED.w) * ISLE_BOX,
            y: ((node.y / MAP_H - (ISLAND_EXPANDED.y - ISLAND_EXPANDED.h / 2)) /
              ISLAND_EXPANDED.h) * ISLE_BOX,
          }
          expect(seat.x).toBeCloseTo(expected.x, 1)
          expect(seat.y).toBeCloseTo(expected.y, 1)
        })
        expect(core.seat.x).toBeCloseTo(ISLE_BOX / 2, 1)
        expect(core.seat.y).toBeCloseTo(ISLE_BOX / 2, 1)
      })

      it('puts every seat inside its own region', () => {
        // The label is printed at the seat. A seat outside its own frontier
        // means a topic named on ground belonging to another topic.
        for (const region of isle.regions) {
          expect(contains(region.polygon, region.seat), `${region.id} seat is outside`).toBe(true)
        }
      })

      it('gives the capital room for the caption printed on it', () => {
        // CORE_WEIGHT exists for exactly this: unweighted, the core's cell is
        // bounded by the inner orbit and comes out smaller than its own label.
        expect(polygonArea(core.polygon)).toBeGreaterThan(3000)
        for (const region of topics) {
          expect(polygonArea(region.polygon)).toBeGreaterThan(400)
        }
      })

      it('seats every topic on land, not in the sea', () => {
        // The one containment the whole figure rests on. A seat outside the
        // coastline is a territory clipped away to nothing and a label
        // floating offshore, and it happens silently: the orbit radii and the
        // coastline wobble are set in two different places, and either one
        // drifting past the other produces it.
        //
        // Rigorous without evaluating a bezier: a closed spline never dips
        // further inside than the chord between two neighbouring ring points,
        // so the ring's smallest radius scaled by cos(pi/n) bounds the coast
        // from below in every direction.
        const c = ISLE_BOX / 2
        const ring = islandRing(isle.key)
        const floor =
          Math.min(...ring.map((p) => Math.hypot(p.x - c, p.y - c))) *
          Math.cos(Math.PI / ISLE_POINTS)

        for (const region of isle.regions) {
          const r = Math.hypot(region.seat.x - c, region.seat.y - c)
          expect(r, `${region.id} is seated off the coast`).toBeLessThan(floor)
        }
      })

      it('draws every region as a closed polygon with real area', () => {
        for (const region of isle.regions) {
          expect(region.polygon.length).toBeGreaterThanOrEqual(3)
          expect(region.d.startsWith('M ')).toBe(true)
          expect(region.d.endsWith(' Z')).toBe(true)
        }
      })

      it('covers the coast without overlapping', () => {
        // Voronoi cells tile the plane, so the areas inside the box have to
        // add up to it. A gap would show as bare sea inside the coastline.
        const total = isle.regions.reduce((n, r) => n + polygonArea(r.polygon), 0)
        expect(total).toBeGreaterThan(ISLE_BOX * ISLE_BOX)
      })
    })
  }

  it('assigns each point to its nearest weighted site', () => {
    // The defining property, checked directly rather than through the drawing.
    for (const isle of ARCHIPELAGO.islands) {
      const sites = isle.regions.map((r) => ({
        id: r.id,
        ...r.seat,
        w: r.kind === 'core' ? CORE_WEIGHT : 0,
      }))
      for (const region of isle.regions) {
        const here = sites.find((s) => s.id === region.id)
        const mine = Math.hypot(here.x - region.seat.x, here.y - region.seat.y) - here.w
        for (const other of sites) {
          if (other.id === region.id) continue
          const theirs = Math.hypot(other.x - region.seat.x, other.y - region.seat.y) - other.w
          expect(mine).toBeLessThanOrEqual(theirs + 1e-9)
        }
      }
    }
  })

  it('falls back to the whole box for a single site', () => {
    const [only] = voronoiCells([{ x: 100, y: 100, w: 0 }])
    expect(only).toHaveLength(4)
    expect(polygonArea(only)).toBeGreaterThan(ISLE_BOX * ISLE_BOX)
  })
})

/* ═══════════════════════════════════════════════════════════════════════
   LABEL COLLISIONS

   A node's label is a fixed CSS size, so in map units its box is `px /
   scale`: the smaller the scale, the larger every label relative to the
   coordinates holding it apart. That makes "does this map's text overlap"
   a question about the geometry *and* the scale floor together, which is
   why it can be answered here rather than only in a browser.

   The numbers below mirror Learn.css (.cmap-node widths, the core's text
   block) and Atlas.jsx (SCALE_MIN). They are deliberately generous: the
   point is to fail while there is still air between two labels, not once
   they have already collided.
═══════════════════════════════════════════════════════════════════════ */
describe('label collisions', () => {
  // Atlas.jsx SCALE_MIN. The map never draws smaller than this.
  const SCALE_MIN = 0.7

  // .cmap-node width: 10rem outer, 8.5rem inner. Height covers the 30px mark,
  // the index line and a two-line label.
  const NODE = { outer: 160, inner: 136, h: 78 }
  // The core's label and caption, not the 13rem disc: the disc is a radial
  // gradient that has faded out by 74%, so the text is what can collide.
  const CORE = { w: 190, h: 96 }

  /** Boxes in map units at the tightest scale the figure is ever drawn at. */
  function boxesFor(map) {
    const px = (v) => v / SCALE_MIN
    const boxes = map.nodes.map((n) => ({
      label: n.label,
      x: n.x,
      y: n.y,
      w: px(n.orbit === 'inner' ? NODE.inner : NODE.outer),
      h: px(NODE.h),
    }))
    boxes.push({ label: `${map.core.label} (core text)`, x: CENTRE.x, y: CENTRE.y, w: px(CORE.w), h: px(CORE.h) })
    return boxes
  }

  const overlap = (a, b) =>
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2

  for (const map of CONCEPT_MAPS) {
    it(`${map.track.key}: no label overlaps another, or the core`, () => {
      const boxes = boxesFor(map)
      const hits = []
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          if (overlap(boxes[i], boxes[j])) hits.push(`${boxes[i].label} ↔ ${boxes[j].label}`)
        }
      }
      expect(hits, `overlapping labels in the ${map.track.key} map`).toEqual([])
    })
  }

  it('the scale floor is what makes that true', () => {
    // Guards the coupling itself: at the old fixed 0.65 the research map drew
    // an inner node through its own core caption, which is the regression
    // this whole block exists to keep out.
    const tooSmall = 0.6
    const px = (v) => v / tooSmall
    const research = CONCEPT_MAPS.find((m) => m.track.key === 'research')
    const core = { x: CENTRE.x, y: CENTRE.y, w: px(CORE.w), h: px(CORE.h) }
    const collides = research.nodes.some((n) =>
      overlap({ x: n.x, y: n.y, w: px(n.orbit === 'inner' ? NODE.inner : NODE.outer), h: px(NODE.h) }, core)
    )
    expect(collides).toBe(true)
    expect(SCALE_MIN).toBeGreaterThan(tooSmall)
  })
})
