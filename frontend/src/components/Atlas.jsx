import { createElement, useEffect, useId, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Lock } from 'lucide-react'
import {
  MAP_W,
  MAP_H,
  CENTRE,
  ORBIT_RADII,
  ARCHIPELAGO,
  ISLAND_EXPANDED,
} from '../lib/conceptMap.js'
import { pixelIsland, straitDots, GRID, DOT } from '../lib/pixelMap.js'
import { lessonIcon } from '../lib/lessonIcons.js'
import { isLessonFree } from '../lib/access.js'

/**
 * The atlas — one figure at two zooms.
 *
 * There used to be four figures, one per level, stacked down a scrolling
 * page. Each was right about its own level and none of them could say
 * anything about the course: no line could cross from one figure into
 * another, so the only statement about how the levels relate was the order
 * they happened to be printed in.
 *
 * So: one surface. Collapsed it is an archipelago — four islands with a
 * labelled strait between consecutive levels. Selecting an island expands its
 * coastline to fill the surface, and the level's map appears on it: the same
 * radial figure as before, from the same coordinates. The two states share
 * MAP_W x MAP_H deliberately, so the surface never changes shape and the
 * expansion is a zoom rather than a cut — the island you clicked is visibly
 * the island you end up standing on.
 *
 * ── Why the topics are ground rather than cards ──
 *
 * A topic used to be a card floating over the figure, and a card is a list
 * item that happens to carry coordinates: it says a topic is *at* a place. An
 * open island is partitioned into territories instead, one per topic plus the
 * capital in the middle, so a topic *is* a place — it has an extent, and it
 * has neighbours. The partition is derived from the node coordinates the map
 * already declares (lib/conceptMap.js), so there is no second layout to drift
 * from the first, and the label prints on its own ground with no box around
 * it.
 *
 * ── The layers ──
 *
 * Two of them over one coordinate space: an SVG for wires and coastlines,
 * HTML for anything with words in it. Text stays out of SVG because it wraps,
 * carries a status mark and takes a focus ring, none of which SVG text does
 * properly — and because the land is drawn through a displacement filter,
 * which would shake any lettering inside it. Neither layer can drift from the
 * other: both read their coordinates from lib/conceptMap.js.
 */

const EASE = [0.22, 1, 0.36, 1]

// One spring for every geometry change in the figure, so the coastline, the
// orbits and the labels arrive together instead of racing each other.
const MORPH = { type: 'spring', stiffness: 170, damping: 24, mass: 0.9 }

// How long the coastline takes to arrive before the territories are surveyed
// onto it.
//
// This used to be a performance guard: the territories went through an
// feDisplacementMap, and a turbulence filter re-runs on every frame the
// element it covers changes size. The raster has no filter, so the wait is now
// purely editorial — the coast arrives, then the partition is drawn on it —
// and it is shorter than it was.
const SETTLE_MS = 360

/** Fractional box to CSS box. No translate: a transform would fight `layout`. */
function boxStyle({ x, y, w, h }) {
  return {
    left: `${(x - w / 2) * 100}%`,
    top: `${(y - h / 2) * 100}%`,
    width: `${w * 100}%`,
    height: `${h * 100}%`,
  }
}

/**
 * How much of a level this visitor can open, and how much of that is read.
 * Both halves are clamped to the same set: counting the whole track against a
 * reachable numerator is what once showed "5/5" beside two padlocked lessons.
 */
function reach(track, completed, user) {
  const reachable = track.lessons.filter((l) => user || isLessonFree(l.id))
  return { total: reachable.length, done: reachable.filter((l) => completed.has(l.id)).length }
}

export default function Atlas({ completed, user, selected, onSelect }) {
  const titleId = useId()
  const navigate = useNavigate()
  const still = useReducedMotion()
  // What the pointer is on: an island key when collapsed, a lesson id when
  // expanded. One slot, because only one of the two states is ever drawn.
  const [activeId, setActiveId] = useState(null)
  // Whether the coastline has finished moving, and the land can be surveyed.
  const [settled, setSettled] = useState(false)
  const { islands, straits } = ARCHIPELAGO

  const island = selected ? islands.find((i) => i.key === selected) : null
  const map = island?.map ?? null

  // Clearing on every change of state stops a readout describing an island
  // that is no longer on screen.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveId(null)
    setSettled(false)
    if (!selected) return undefined
    const t = setTimeout(() => setSettled(true), still ? 0 : SETTLE_MS)
    return () => clearTimeout(t)
  }, [selected, still])

  useEffect(() => {
    if (!selected) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onSelect(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected, onSelect])

  // Which topics stay lit while one is active: itself and anything it links to.
  const neighbours = new Set()
  if (map && activeId) {
    neighbours.add(activeId)
    for (const edge of map.edges) {
      if (edge.from === activeId) neighbours.add(edge.to)
      if (edge.to === activeId) neighbours.add(edge.from)
    }
  }

  return (
    <figure
      className={`cmap${island ? ' is-open' : ''}`}
      // The surface dimensions come from the same constants the coordinates
      // do. Restating them in the stylesheet would let the container's aspect
      // ratio drift from the viewBox's, which distorts every stroke and slides
      // every label off the ground it belongs to.
      style={{
        '--cmap-w': MAP_W,
        '--cmap-h': MAP_H,
        ...(island
          ? { '--_track-color': map.track.color, '--_track-rgb': map.track.rgb }
          : null),
      }}
      aria-labelledby={titleId}
      onMouseLeave={() => setActiveId(null)}
    >
      <figcaption id={titleId} className="cmap-sr">
        {island
          ? `Concept map for ${map.track.topic}: ${map.nodes.length} topics arranged around ${map.core.label}, each holding a territory of the island. Topics on the inner ring are directly about ${map.core.label}; lines between topics mark a relationship, described when a topic is selected.`
          : `An atlas of the curriculum: ${islands.length} levels drawn as islands, with a labelled crossing between consecutive levels. Select a level to open its map of topics.`}
      </figcaption>

      <div className="cmap-surface">
        <svg
          className="cmap-wires"
          viewBox={`0 0 ${MAP_W} ${MAP_H}`}
          aria-hidden="true"
          focusable="false"
        >
          {/* ── The straits: only a thing while the whole sea is in view ── */}
          <AnimatePresence>
            {!island &&
              straits.map((strait) => {
                const live = activeId === strait.from || activeId === strait.to
                const dots = straitDots(strait)
                return (
                  <Motion.g
                    key={strait.id}
                    className={`cmap-strait${activeId ? (live ? ' is-live' : ' is-dim') : ''}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3, ease: EASE }}
                  >
                    {dots.map((dot, i) => (
                      <Motion.rect
                        key={i}
                        className={`cmap-strait-dot is-${dot.kind}`}
                        // Ports are drawn a step larger, centred on the same
                        // point, so the run still reads as one line.
                        x={dot.x - (dot.kind === 'port' ? DOT : DOT / 2)}
                        y={dot.y - (dot.kind === 'port' ? DOT : DOT / 2)}
                        width={dot.kind === 'port' ? DOT * 2 : DOT}
                        height={dot.kind === 'port' ? DOT * 2 : DOT}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        // Laid down from the earlier level toward the later
                        // one, which is the direction the crossing is read in.
                        transition={{ duration: 0.2, delay: i * 0.045, ease: EASE }}
                      />
                    ))}
                  </Motion.g>
                )
              })}
          </AnimatePresence>

          {/* ── The open level's own wires, laid over the land ── */}
          <AnimatePresence>
            {island && settled && (
              <Motion.g
                key={island.key}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
              >
                {/* The graticule. Faint on purpose: the two rings are the rule
                    the topics are seated by (inner means "directly about the
                    core"), and saying so quietly is what keeps them from
                    competing with the frontiers drawn in the ground. */}
                {Object.values(ORBIT_RADII).map(({ rx, ry }) => (
                  <Motion.ellipse
                    key={rx}
                    className="cmap-orbit"
                    cx={CENTRE.x}
                    cy={CENTRE.y}
                    rx={rx * MAP_W}
                    ry={ry * MAP_H}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={MORPH}
                  />
                ))}

                {map.spokes.map((spoke, i) => (
                  <Motion.line
                    key={spoke.id}
                    className={`cmap-spoke${activeId ? (spoke.to === activeId ? ' is-live' : ' is-dim') : ''}`}
                    x1={spoke.x1}
                    y1={spoke.y1}
                    x2={spoke.x2}
                    y2={spoke.y2}
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.45, delay: i * 0.04, ease: EASE }}
                  />
                ))}

                {map.edges.map((edge, i) => {
                  const live = activeId != null && (edge.from === activeId || edge.to === activeId)
                  return (
                    <Motion.path
                      key={edge.id}
                      className={`cmap-edge${activeId ? (live ? ' is-live' : ' is-dim') : ''}`}
                      d={`M ${edge.x1} ${edge.y1} Q ${edge.cx} ${edge.cy} ${edge.x2} ${edge.y2}`}
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.5, delay: 0.08 + i * 0.035, ease: EASE }}
                    />
                  )
                })}
              </Motion.g>
            )}
          </AnimatePresence>
        </svg>

        {/* ── The islands ──
            All four stay mounted. The selected one is handed the expanded box
            and framer-motion's `layout` measures the difference, which is what
            makes the coastline you clicked the coastline you land on.
            Unmounting one element and mounting a bigger one in its place would
            give a crossfade between two shapes instead of a growth. */}
        {islands.map((isle, i) => (
          <Isle
            key={isle.key}
            isle={isle}
            order={i}
            open={isle.key === selected}
            hidden={selected != null && isle.key !== selected}
            settled={settled}
            still={still}
            activeId={activeId}
            neighbours={neighbours}
            completed={completed}
            user={user}
            onOpen={onSelect}
            onActive={setActiveId}
            onGo={navigate}
          />
        ))}

        {/* ── The capital, and the topics seated on their ground ── */}
        <AnimatePresence>
          {island && (
            <Motion.div
              key={island.key}
              className="cmap-topics"
              // Scaled up about the centre rather than each label flying from
              // the capital on its own: one transform spreads the ring outward
              // correctly at any rendered width, where per-label offsets would
              // have to be recomputed from the surface's measured size.
              initial={{ opacity: 0, scale: 0.86 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={MORPH}
            >
              <Motion.div
                className="cmap-core"
                style={{
                  left: `${(CENTRE.x / MAP_W) * 100}%`,
                  top: `${(CENTRE.y / MAP_H) * 100}%`,
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35, delay: 0.12, ease: EASE }}
              >
                <span className="cmap-core-label">{map.core.label}</span>
                <span className="cmap-core-caption">{map.core.caption}</span>
              </Motion.div>

              {map.nodes.map((node, i) => (
                <Node
                  key={node.id}
                  node={node}
                  index={i}
                  map={map}
                  activeId={activeId}
                  neighbours={neighbours}
                  completed={completed}
                  user={user}
                  onActive={setActiveId}
                />
              ))}
            </Motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* The readout. A fixed slot rather than a tooltip: a tooltip moves
          under the pointer and covers the very lines it is describing, and a
          slot that is always there stops the figure jumping as you scan it. */}
      <div className="cmap-readout" aria-live="polite">
        {island ? (
          <MapReadout map={map} activeId={activeId} />
        ) : (
          <SeaReadout islands={islands} straits={straits} activeId={activeId} />
        )}
      </div>
    </figure>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   ONE ISLAND
═══════════════════════════════════════════════════════════════════════ */

/**
 * One island: land, shoreline, and — once open and arrived — the territories
 * its topics hold. All of it drawn as cells.
 *
 * The shading used to be three vector tricks stacked: a radial gradient, four
 * scaled copies of the coastline as contours, and an feTurbulence grain. That
 * read as a shape with texture on it rather than as terrain, and it cost two
 * filters an island, one of which re-ran on every frame the coastline changed
 * size.
 *
 * Now the elevation is real. lib/pixelMap.js rasterises the same coastline
 * into a cell grid, works out how far inland each cell is and how close to the
 * island's declared peak, and hands back one path per band. Height is a fact
 * about the ground rather than a gradient laid over it, so the bands narrow
 * toward the summit the way land does, and the dither along each boundary is
 * the classic pixel-art gradient rather than noise.
 *
 * Every coordinate in those paths is a whole number in cell space, which is
 * what the viewBox below counts in. That is the fix for soft edges: there is
 * no sub-pixel geometry left to antialias, at any zoom or device ratio.
 */
function Isle({
  isle,
  order,
  open,
  hidden,
  settled,
  still,
  activeId,
  neighbours,
  completed,
  user,
  onOpen,
  onActive,
  onGo,
}) {
  const { track } = isle.map
  const { done, total } = reach(track, completed, user)
  const TrackIcon = track.icon
  // Memoised in the module, so this is a map lookup rather than a raster.
  const px = pixelIsland(isle.map)

  // Where a dismissed island goes: outward, away from the middle of the
  // surface. Fading them in place reads as four things switching off; sliding
  // them out of frame reads as the view moving in on the one you chose.
  const drift = hidden
    ? { x: (isle.box.x - 0.5) * 320, y: (isle.box.y - 0.5) * 260, scale: 0.82, opacity: 0 }
    : { x: 0, y: 0, scale: 1, opacity: 1 }

  // A resting archipelago is a diagram; a drifting one is a place. Small
  // enough to be felt rather than watched, and out of phase island to island
  // so the four never pulse together.
  const float =
    still || open || hidden
      ? { y: 0 }
      : {
          y: [0, -5, 0, 4, 0],
          transition: { duration: 13 + order * 2.5, repeat: Infinity, ease: 'easeInOut' },
        }

  const body = (
    <>
      <Motion.div className="isle-body" animate={drift} transition={MORPH}>
        <Motion.div className="isle-float" animate={float}>
          <svg
            className="isle-coast"
            // Counted in cells, not in island units. Every path below is a
            // string of integers in this space, so nothing lands on a half
            // coordinate and there is no soft edge to render.
            viewBox={`0 0 ${GRID} ${GRID}`}
            preserveAspectRatio="none"
            shapeRendering="crispEdges"
            aria-hidden="true"
            focusable="false"
          >
            {/* Surf: sea cells that touch land, broken up so the island is not
                simply outlined. Drawn under the land, so a cell can never sit
                on top of the shore it belongs to. */}
            <path className="isle-foam" d={px.foam} />

            {/* Rocks offshore. Scenery rather than land: they carry no
                elevation and belong to no topic, so they are drawn here and
                never appear in the bands or the territories below. */}
            <path className="isle-islet" d={px.islets} />
            <path className="isle-islet-edge" d={px.isletCoast} />

            {/* Elevation, low to high. Painted in order, each band a flat
                colour: the gradient a reader sees along a boundary is the
                ordered dither in pixelMap.js, not a fill. */}
            {px.bands.map((band) => (
              <path key={band.name} className={`isle-band is-${band.name}`} d={band.d} />
            ))}

            {/* Territories. No clip path: a region only ever holds cells that
                are already land, so there is nothing to clip away. */}
            <AnimatePresence>
              {open && settled && (
                <Motion.g
                  key="regions"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  {px.regions.map((region, i) => {
                    const state =
                      region.id === activeId
                        ? ' is-active'
                        : activeId && neighbours.has(region.id)
                          ? ' is-near'
                          : activeId && region.kind === 'topic'
                            ? ' is-far'
                            : ''
                    const topic = region.kind === 'topic'
                    return (
                      <Motion.g
                        key={region.id}
                        className={`isle-region is-${region.kind}${i % 2 ? ' is-alt' : ''}${state}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        // Surveyed outward from the capital, in reading order,
                        // so the partition arrives as an argument rather than
                        // as a shape that was always there.
                        transition={{ duration: 0.3, delay: i * 0.05, ease: EASE }}
                        onMouseEnter={topic ? () => onActive(region.id) : undefined}
                        onClick={
                          topic ? () => onGo(regionHref(isle.map, region.id, user)) : undefined
                        }
                      >
                        {/* The wash carries the hit area, so it is present at
                            every state even when it paints almost nothing. */}
                        <path className="isle-region-fill" d={region.d} />
                        <path className="isle-region-edge" d={region.border} />
                      </Motion.g>
                    )
                  })}
                </Motion.g>
              )}
            </AnimatePresence>

            {/* The shoreline: the land's own outline, one cell edge wide. */}
            <path className="isle-shore" d={px.coast} />
          </svg>

          <AnimatePresence>
            {!open && (
              <Motion.span
                className="isle-plate"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.3, delay: 0.1 }}
                aria-hidden="true"
              >
                {/* A card, not text laid straight on the terrain: the ground
                    underneath runs from the lightest band to the darkest
                    within one island, and text-shadow halos (as cmap-core
                    uses) assume a single background tone to glow against.
                    Nothing here can, so the label gets an actual panel. */}
                <span className="isle-plate-card">
                  <span className="isle-icon">
                    <TrackIcon size={17} />
                  </span>
                  <span className="isle-part">Level {isle.part}</span>
                  <span className="isle-name">{isle.name}</span>
                  <span className="isle-topic">{track.topic}</span>
                  <span className="isle-count">
                    {done > 0 ? `${done}/${total} read` : `${track.lessons.length} lessons`}
                  </span>
                  <span className="isle-cue">Select to open</span>
                </span>
              </Motion.span>
            )}
          </AnimatePresence>
        </Motion.div>
      </Motion.div>
    </>
  )

  const shared = {
    layout: true,
    transition: MORPH,
    className: `isle${open ? ' is-open' : ''}${activeId === isle.key ? ' is-active' : ''}`,
    style: {
      ...boxStyle(open ? ISLAND_EXPANDED : isle.box),
      '--_track-color': track.color,
      '--_track-rgb': track.rgb,
    },
  }

  // Open, the island is ground rather than a control: its territories and the
  // labels on them are what respond, and a button wrapped around all of it
  // would swallow their clicks.
  if (open) {
    return (
      <Motion.div {...shared} aria-hidden="true">
        {body}
      </Motion.div>
    )
  }

  return (
    <Motion.button
      type="button"
      {...shared}
      disabled={hidden}
      onClick={() => onOpen(isle.key)}
      onMouseEnter={() => onActive(isle.key)}
      onFocus={() => onActive(isle.key)}
      onBlur={() => onActive(null)}
      aria-label={`Level ${isle.part}, ${isle.name}: ${track.topic}. ${total} lessons, ${done} read. Open the map.`}
    >
      {body}
    </Motion.button>
  )
}

/** Where a topic goes, which is the sign-in page when it is not free yet. */
function regionHref(map, id, user) {
  const locked = !user && !isLessonFree(id)
  if (locked) return '/login'
  return `${map.track.linkPrefix}${id}${map.track.suffix || ''}`
}

/**
 * One topic's label, seated on its own ground.
 *
 * No card: the territory under it already says where the topic is and how far
 * it reaches, and a box drawn on top would fence the label off from the
 * ground it names. What is left is a mark at the seat and the name under it,
 * with a halo thin enough to keep the words legible over contour lines.
 */
function Node({ node, index, map, activeId, neighbours, completed, user, onActive }) {
  const { track } = map
  const done = completed.has(node.id)
  const locked = !user && !isLessonFree(node.id)
  const dim = activeId != null && !neighbours.has(node.id)

  const className = [
    'cmap-node',
    `is-${node.orbit}`,
    // Which side of its mark the name goes on. Always below reads fine on the
    // rim of a big ring and stops reading the moment the ring tightens: a
    // topic at twelve o'clock then prints its name straight across the
    // capital's caption. Flipping on the half puts every name on the far side
    // of its seat from the middle, which is where a map puts them anyway.
    node.y < CENTRE.y ? 'is-above' : '',
    node.id === activeId ? 'is-active' : '',
    dim ? 'is-dim' : '',
    done ? 'is-done' : '',
    locked ? 'is-locked' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Motion.div
      className="cmap-seat"
      style={{ left: `${(node.x / MAP_W) * 100}%`, top: `${(node.y / MAP_H) * 100}%` }}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.2 + index * 0.05, ease: EASE }}
    >
      <Link
        to={locked ? '/login' : `${track.linkPrefix}${node.id}${track.suffix || ''}`}
        className={className}
        aria-label={
          locked
            ? `${node.label} — sign in to open`
            : `Open ${node.label}${done ? ' (completed)' : ''}`
        }
        onMouseEnter={() => onActive(node.id)}
        onFocus={() => onActive(node.id)}
        onBlur={() => onActive(null)}
      >
        <span className="cmap-node-mark" aria-hidden="true">
          {/* createElement, not <Icon />: lessonIcon() picks the component at
              render time, and a capitalized local bound to a call is what the
              lint rule against components-created-during-render catches. */}
          {locked
            ? <Lock size={12} />
            : done
              ? <Check size={13} />
              : createElement(lessonIcon(node.id), { size: 15 })}
        </span>
        <span className="cmap-node-copy">
          <span className="cmap-node-num">{String(node.index + 1).padStart(2, '0')}</span>
          <span className="cmap-node-label">{node.label}</span>
        </span>
      </Link>
    </Motion.div>
  )
}

/**
 * What the active topic connects to, as text. These labels started life drawn
 * on the curves themselves, which is where a concept map traditionally puts
 * them and where they did not fit: a chord's midpoint lands under a label as
 * often as not, and three chords off one topic stack their captions in the
 * same square inch. Down here they are body text at a size you can read, and
 * the lit lines above still say which pairs they describe.
 */
function MapReadout({ map, activeId }) {
  const node = activeId ? map.nodes.find((n) => n.id === activeId) : null

  if (!node) {
    return (
      <span className="cmap-readout-idle">
        Point at a territory to see what it connects to, or select one to open
        it. Press Escape to sail back out.
      </span>
    )
  }

  const byId = new Map(map.nodes.map((n) => [n.id, n]))
  const links = map.edges
    .filter((e) => e.from === activeId || e.to === activeId)
    .map((e) => {
      const other = e.from === activeId ? e.to : e.from
      return { id: e.id, label: e.label, other: byId.get(other)?.label ?? other }
    })

  return (
    <>
      <span className="cmap-readout-label">{node.label}</span>
      <span className="cmap-readout-caption">{node.caption}</span>
      <ul className="cmap-readout-links">
        {node.orbit === 'inner' && (
          <li className="is-core">
            <span className="cmap-readout-other">{map.core.label}</span>
            directly about the level&apos;s central object
          </li>
        )}
        {links.map((link) => (
          <li key={link.id}>
            <span className="cmap-readout-other">{link.other}</span>
            {link.label}
          </li>
        ))}
      </ul>
    </>
  )
}

/** The same readout for the sea: what a level is, and what it opens onto. */
function SeaReadout({ islands, straits, activeId }) {
  const isle = activeId ? islands.find((i) => i.key === activeId) : null

  if (!isle) {
    return (
      <span className="cmap-readout-idle">
        Point at a level to see what it covers, or select one to open its map of topics.
      </span>
    )
  }

  const byKey = new Map(islands.map((i) => [i.key, i]))
  const crossings = straits
    .filter((s) => s.from === activeId || s.to === activeId)
    .map((s) => {
      const other = s.from === activeId ? s.to : s.from
      return { id: s.id, label: s.label, other: byKey.get(other)?.name ?? other }
    })

  return (
    <>
      <span className="cmap-readout-label">
        Level {isle.part} · {isle.name}
      </span>
      <span className="cmap-readout-caption">{isle.map.scope}</span>
      <ul className="cmap-readout-links">
        <li className="is-core">
          <span className="cmap-readout-other">{isle.map.core.label}</span>
          the object at the centre of this level&apos;s map
        </li>
        {crossings.map((c) => (
          <li key={c.id}>
            <span className="cmap-readout-other">{c.other}</span>
            {c.label}
          </li>
        ))}
      </ul>
    </>
  )
}

/**
 * The editorial matter for the open level. It sits above the figure because
 * it is prose, and it swaps with the selection because it is about *that*
 * level: four levels' worth of standfirst printed down one page is exactly
 * what the atlas replaced.
 */
export function AtlasBrief({ island, completed, user, onBack }) {
  const { map, part, name } = island
  const { track } = map
  const TrackIcon = track.icon
  const first = track.lessons[0]
  const { done, total } = reach(track, completed, user)

  return (
    <Motion.section
      className="atlas-brief"
      style={{ '--_part-color': track.color, '--_part-rgb': track.rgb }}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.28, ease: EASE }}
      aria-label={`Level ${part}, ${name}`}
    >
      <header className="atlas-part-head">
        <button type="button" className="atlas-back" onClick={onBack}>
          <ArrowLeft size={14} aria-hidden="true" /> Atlas
        </button>
        <span className="atlas-part-icon" aria-hidden="true">
          <TrackIcon size={17} />
        </span>
        <span className="atlas-part-number">Level {part}</span>
        <h2 className="atlas-part-title">
          {name}
          <span className="atlas-part-topic">{track.topic}</span>
        </h2>
        <span className="atlas-part-count">
          {done > 0 ? `${done}/${total} read` : `${track.lessons.length} lessons`}
        </span>
      </header>

      <div className="atlas-part-intro">
        <p className="atlas-scope">{map.scope}</p>
        <div className="atlas-part-aside">
          <p className="atlas-prereq">
            <span>Assumes</span>
            {map.prereq}
          </p>
          <Link to={`${track.linkPrefix}${first.id}${track.suffix || ''}`} className="atlas-begin">
            Begin Level {part} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Motion.section>
  )
}
