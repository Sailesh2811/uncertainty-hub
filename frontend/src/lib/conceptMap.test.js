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
