import { createElement, useLayoutEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion } from 'framer-motion'
import { ArrowRight, Check, Lock } from 'lucide-react'
import { buildAtlasLayout, LABEL_OFFSET } from '../lib/atlasLayout.js'
import { lessonIcon } from '../lib/lessonIcons.js'
import { isLessonFree } from '../lib/access.js'
import { curriculumProgress } from '../lib/curriculum.js'

/**
 * The atlas — four level columns, open, on one screen.
 *
 * This has been four radial maps down a page, then four islands you opened one
 * at a time, then those same radial maps side by side on a canvas three times
 * wider than any screen. The ring is what defeated all three: it spends its
 * width on empty middle, so seating ten labels without collision forced a
 * canvas nobody could see at once, and the curriculum arrived through a
 * horizontal scrollbar. A ring also draws a boundary, and a boundary says the
 * four levels are four separate things when the page's whole job is to say
 * they are one sequence.
 *
 * So: columns. Lessons stack downward, which is the direction a screen has to
 * spare; the four levels sit side by side in curriculum order, so left to
 * right *is* the progression; and nothing is enclosed, so nothing reads as
 * separate. Every lesson hangs off its level's spine and every level is
 * strung to the next by a labelled crossing, which is what makes the whole
 * figure one connected graph rather than four charts sharing a page.
 *
 * There is no panning, no zooming and no scrollbar inside the figure — the
 * geometry is computed to fit the box it is given (lib/atlasLayout.js), and
 * where it genuinely cannot, it wraps to more bands and the *page* grows
 * downward. Removing the canvas removed drag-to-pan, keyboard panning and the
 * scroll-position tracking with it; none of it has anything to do with
 * reading a curriculum.
 */

const EASE = [0.22, 1, 0.36, 1]

/** Fallback box before the first measurement, and the floor for a silly one. */
const FALLBACK = { w: 1280, h: 640 }

/** Room kept below the board for the readout, when sizing from the viewport.
 *  The readout is a 5rem minimum plus its own padding, so this is that and a
 *  little; anything beyond is height taken off the map for nothing. */
const RESERVE_BELOW = 120

export default function Atlas({ completed, user, focusLevel }) {
  const titleId = useId()
  const boardRef = useRef(null)
  const [activeId, setActiveId] = useState(null)
  const [box, setBox] = useState(FALLBACK)

  /* Measure the board and lay the figure out inside it.
     Read synchronously before paint, and again on window resize, rather than
     from a ResizeObserver alone: RO delivers at the end of a frame, so
     anywhere frames are not being produced its first callback never arrives
     and the figure stays stuck at the fallback size. RO is kept underneath for
     the case a resize event cannot see. */
  useLayoutEffect(() => {
    const el = boardRef.current
    if (!el) return
    const measure = () => {
      const w = el.clientWidth
      // Height comes from the viewport and the board's own top edge, not from
      // the board, so that growing the board below cannot feed back into the
      // measurement and oscillate.
      const top = el.getBoundingClientRect().top
      const h = Math.max(320, window.innerHeight - top - RESERVE_BELOW)
      if (w > 0) setBox({ w, h })
    }
    measure()
    window.addEventListener('resize', measure)
    let ro
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure)
      ro.observe(el)
    }
    return () => {
      window.removeEventListener('resize', measure)
      ro?.disconnect()
    }
  }, [])

  const layout = buildAtlasLayout(box.w, box.h)

  // Which topics stay lit with the hovered one: itself and anything it links
  // to. Relations never cross levels, so a node's are always in its own column.
  const activeColumn = activeId
    ? layout.columns.find((c) => c.nodes.some((n) => n.id === activeId))
    : null
  const neighbours = new Set()
  if (activeColumn && activeId) {
    neighbours.add(activeId)
    for (const arc of activeColumn.arcs) {
      if (arc.from === activeId) neighbours.add(arc.to)
      if (arc.to === activeId) neighbours.add(arc.from)
    }
  }

  /** Skip to a level: scroll its column into view and land focus on its first
      lesson. On a wide screen every column is already visible, so the useful
      half is the focus move — it is the keyboard's way past 10 links. */
  const skipTo = (key) => {
    const el = boardRef.current?.querySelector(`[data-column="${key}"] .cmap-chip`)
    if (!el) return
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    el.focus({ preventScroll: true })
  }

  return (
    <figure className="cmap" aria-labelledby={titleId}>
      <figcaption id={titleId} className="cmap-sr">
        An atlas of the curriculum: four levels as four columns in order, each
        a central object with its lessons hanging beneath it, a curve for every
        relation between two lessons in a level, and a labelled crossing from
        each level to the next. Point at a topic to see what it connects to,
        and select one to open it.
      </figcaption>

      {/* The strip above the map. It carries the one thing the page could not
          previously answer — which of the 26 to open next — on the left, and
          the level jumps on the right. It costs no height the map was using:
          the rail was already here. */}
      <nav className="cmap-rail" aria-label="Curriculum">
        <Resume completed={completed} user={user} />
        <span className="cmap-rail-lead">Jump to</span>
        {layout.columns.map((col) => (
          <button
            key={col.key}
            type="button"
            className={`cmap-rail-stop${focusLevel === col.key ? ' is-current' : ''}`}
            style={{ '--_track-color': col.color }}
            onClick={() => skipTo(col.key)}
          >
            <span className="cmap-rail-num">L{col.part}</span>
            <span className="cmap-rail-name">{col.name}</span>
          </button>
        ))}
      </nav>

      <div
        className="cmap-board"
        ref={boardRef}
        style={{ height: layout.height }}
        onMouseLeave={() => setActiveId(null)}
      >
        <svg
          className="cmap-wires"
          width={layout.width}
          height={layout.height}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          aria-hidden="true"
          focusable="false"
        >
          {/* The crossings, drawn first and lowest: they are the weakest claim
              on the figure, that you can get from this level to that one. */}
          {layout.straits.map((s) => (
            <line key={s.id} className="cmap-strait" x1={s.x1} y1={s.y} x2={s.x2} y2={s.y} />
          ))}

          {/* The floor. One hairline per band, at the row its longest column
              ends on, so the four columns read as one figure with a baseline
              rather than as four lists of different lengths. */}
          {layout.floors.map((f) => (
            <line key={f.band} className="cmap-floor" x1={f.x1} y1={f.y} x2={f.x2} y2={f.y} />
          ))}

          {layout.columns.map((col) => (
            <g
              key={col.key}
              style={{ '--_track-color': col.color, '--_track-rgb': col.rgb }}
            >
              {/* The spine. Every lesson marker sits *on* it rather than being
                  ticked off it, so one line carries "these belong to that". */}
              <line
                className={`cmap-spine${activeColumn && activeColumn.key !== col.key ? ' is-dim' : ''}`}
                x1={col.spineX}
                y1={col.spineTop}
                x2={col.spineX}
                y2={col.spineBottom}
              />

              {/* The stretch from the last lesson down to the floor: faded
                  and dashed, because there is no content in it. */}
              {col.spineTail && (
                <line
                  className={`cmap-spine-tail${activeColumn && activeColumn.key !== col.key ? ' is-dim' : ''}`}
                  x1={col.spineX}
                  y1={col.spineTail.y1}
                  x2={col.spineX}
                  y2={col.spineTail.y2}
                />
              )}

              {col.arcs.map((arc) => {
                const live = activeId != null && (arc.from === activeId || arc.to === activeId)
                return (
                  <path
                    key={arc.id}
                    className={`cmap-edge${activeId ? (live ? ' is-live' : ' is-dim') : ''}`}
                    d={arc.d}
                  />
                )
              })}
            </g>
          ))}
        </svg>

        {/* Crossing labels: HTML, because they wrap. */}
        {layout.straits.map((s) => (
          <span
            key={s.id}
            className="cmap-strait-label"
            style={{ left: s.labelX, top: s.labelY, maxWidth: s.labelMaxW }}
          >
            {s.label}
          </span>
        ))}

        {layout.columns.map((col) => (
          <Column
            key={col.key}
            col={col}
            activeId={activeId}
            activeColumn={activeColumn}
            neighbours={neighbours}
            completed={completed}
            user={user}
            onActive={setActiveId}
          />
        ))}
      </div>

      <div className="cmap-readout" aria-live="polite">
        <MapReadout column={activeColumn} activeId={activeId} />
      </div>
    </figure>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   ONE LEVEL COLUMN
═══════════════════════════════════════════════════════════════════════ */

function Column({ col, activeId, activeColumn, neighbours, completed, user, onActive }) {
  const dimmed = activeColumn && activeColumn.key !== col.key
  const reachable = col.lessons.filter((l) => user || isLessonFree(l.id))
  const done = reachable.filter((l) => completed.has(l.id)).length

  return (
    <div
      className={`cmap-column${dimmed ? ' is-dim' : ''}`}
      data-column={col.key}
      style={{ '--_track-color': col.color, '--_track-rgb': col.rgb }}
    >
      {/* The level's header. Type on the figure, not a card on top of it. */}
      <div
        className="cmap-head"
        style={{ left: col.headerX, top: col.headerY, maxWidth: col.chipMaxW }}
      >
        <span className="cmap-head-num">
          Level {col.part} · {col.name}
        </span>
        <span className="cmap-head-topic">{col.topic}</span>
      </div>

      {/* The core object the level is about. */}
      <div className="cmap-core" style={{ left: col.core.x, top: col.core.y }}>
        <span className="cmap-core-mark" aria-hidden="true" />
        <span className="cmap-core-text" style={{ maxWidth: col.core.labelMaxW }}>
          <span className="cmap-core-label">{col.core.label}</span>
          <span className="cmap-core-caption">{col.core.caption}</span>
          {/* Plain text, not a link. Progress and the way in both moved to the
              footer, and two competing entry points on one column meant the
              reader had to choose between them without being told apart. */}
          <span className="cmap-core-count">{col.lessons.length} lessons</span>
        </span>
      </div>

      <ColumnFoot col={col} done={done} reachable={reachable} completed={completed} />

      {col.nodes.map((node, i) => (
        <Chip
          key={node.id}
          node={node}
          index={i}
          col={col}
          activeId={activeId}
          neighbours={neighbours}
          completed={completed}
          user={user}
          onActive={onActive}
        />
      ))}
    </div>
  )
}

/** One lesson: a marker seated on the spine, with its name beside it. */
function Chip({ node, index, col, activeId, neighbours, completed, user, onActive }) {
  const done = completed.has(node.id)
  const locked = !user && !isLessonFree(node.id)
  const dim = activeId != null && !neighbours.has(node.id)

  const className = [
    'cmap-chip',
    node.id === activeId ? 'is-active' : '',
    dim ? 'is-dim' : '',
    done ? 'is-done' : '',
    locked ? 'is-locked' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    // A plain wrapper, not a Motion one: framer-motion owns an element's whole
    // transform once it animates it, which would drop the translate that seats
    // the marker on the spine.
    <div className="cmap-seat" style={{ left: node.x, top: node.y }}>
      <Motion.div
        initial={{ opacity: 0, x: -6 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3, delay: 0.05 + index * 0.03, ease: EASE }}
      >
        <Link
          to={locked ? '/login' : `${col.linkPrefix}${node.id}${col.suffix}`}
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
          <span className="cmap-chip-mark" aria-hidden="true">
            {/* createElement, not <Icon />: lessonIcon() picks the component at
                render time, and a capitalized local bound to a call is what the
                lint rule against components-created-during-render catches. */}
            {locked
              ? <Lock size={12} />
              : done
                ? <Check size={13} />
                : createElement(lessonIcon(node.id), { size: 14 })}
          </span>
          <span className="cmap-chip-text" style={{ maxWidth: node.labelMaxW }}>
            <span className="cmap-chip-num">{String(node.index + 1).padStart(2, '0')}</span>
            <span className="cmap-chip-label">{node.label}</span>
          </span>
        </Link>
      </Motion.div>
    </div>
  )
}

/**
 * The level footer, under the band's floor.
 *
 * Two jobs at once. It fills the space a short column used to leave empty,
 * which is what stops the band reading as a broken figure; and it is where
 * this level answers "how far am I, and what do I open next" — previously
 * nowhere on the page, in any form.
 *
 * The verb is chosen from the state rather than fixed: a level nobody has
 * started says Start, one in progress says Continue and names the lesson, and
 * one finished says so. A signed-out reader who has read the whole free head
 * of a track is finished with what they can reach, so the honest next step
 * there is the sign-in page and not the lesson behind the padlock.
 */
function ColumnFoot({ col, done, reachable, completed }) {
  const total = reachable.length
  const next = reachable.find((l) => !completed.has(l.id))
  const lockedAhead = col.lessons.length - total

  let verb, label, to
  if (next) {
    verb = done === 0 ? 'Start' : 'Continue'
    label = next.label
    to = `${col.linkPrefix}${next.id}${col.suffix}`
  } else if (lockedAhead > 0) {
    verb = 'Sign in'
    label = `for ${lockedAhead} more`
    to = '/login'
  } else {
    verb = 'Level read'
    label = 'go and build one'
    to = '/projects'
  }

  const pct = total ? Math.round((done / total) * 100) : 0

  return (
    <div
      className="cmap-foot"
      style={{ left: col.spineX, top: col.footY, width: col.chipMaxW + LABEL_OFFSET }}
    >
      <span
        className="cmap-foot-meter"
        role="progressbar"
        aria-valuenow={done}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-label={`${col.name}: ${done} of ${total} lessons read`}
      >
        <span className="cmap-foot-fill" style={{ width: `${pct}%` }} />
      </span>
      <span className="cmap-foot-count">
        {done} of {total} read
        {lockedAhead > 0 ? ` · ${lockedAhead} locked` : ''}
      </span>
      <Link to={to} className="cmap-foot-link">
        <span className="cmap-foot-verb">{verb}</span>
        <span className="cmap-foot-next">{label}</span>
        <ArrowRight size={12} aria-hidden="true" />
      </Link>
    </div>
  )
}

/**
 * The one lesson to open next, across the whole curriculum.
 *
 * The level footers answer the question per level; this answers it once, for
 * a reader who does not yet know which level they are on. It sits in the rail
 * because the rail was already there, so the answer costs the map no height.
 */
function Resume({ completed, user }) {
  const { done, reachable, total, lockedAhead, next } = curriculumProgress(completed, {
    signedIn: Boolean(user),
  })

  // Through the track's own prefix and suffix: the research track carries
  // `?level=research`, and a bare /lesson/ link would drop it.
  const to = next
    ? `${next.track.linkPrefix}${next.id}${next.track.suffix || ''}`
    : lockedAhead > 0
      ? '/login'
      : '/projects'
  const verb = next ? (done === 0 ? 'Start' : 'Continue') : lockedAhead > 0 ? 'Sign in' : 'Done'
  const what = next ? next.label : lockedAhead > 0 ? `for ${lockedAhead} more lessons` : 'all read'

  return (
    <div className="cmap-resume">
      <Link to={to} className="cmap-resume-link">
        <span className="cmap-resume-verb">{verb}</span>
        <span className="cmap-resume-what">{what}</span>
        <ArrowRight size={13} aria-hidden="true" />
      </Link>
      <span className="cmap-resume-count">
        {done} of {reachable === total ? total : `${reachable} free`} read
      </span>
    </div>
  )
}

/**
 * What the active topic connects to, as text. These labels started life drawn
 * on the curves themselves, which is where a concept map traditionally puts
 * them and where they did not fit: three arcs off one topic stack their
 * captions in the same square inch. Down here they are body text at a size you
 * can read, and the lit curves above still say which pairs they describe.
 */
function MapReadout({ column, activeId }) {
  const node = column && activeId ? column.nodes.find((n) => n.id === activeId) : null

  if (!node) {
    return (
      <span className="cmap-readout-idle">
        Point at a topic to see what it connects to, or select one to open it.
      </span>
    )
  }

  const byId = new Map(column.nodes.map((n) => [n.id, n]))
  const links = column.arcs
    .filter((a) => a.from === activeId || a.to === activeId)
    .map((a) => {
      const other = a.from === activeId ? a.to : a.from
      return { id: a.id, label: a.label, other: byId.get(other)?.label ?? other }
    })

  return (
    <>
      <span className="cmap-readout-label">{node.label}</span>
      <span className="cmap-readout-caption">{node.caption}</span>
      <ul className="cmap-readout-links">
        <li className="is-core">
          <span className="cmap-readout-other">{column.core.label}</span>
          {node.orbit === 'inner'
            ? "directly about the level's central object"
            : 'about what that object makes possible'}
        </li>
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
