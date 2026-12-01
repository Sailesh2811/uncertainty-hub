import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  QPATH_CHAPTERS,
  QPATH_UNITS,
  QPATH_TRACKS,
  chaptersInUnit,
  chapterLabel,
  unitOf,
  trackOf,
} from '../lib/qpathChapters'
import { chapterProgress, chosenPath, choosePath } from '../lib/qpathProgress'
import { COURSES } from '../lib/courses'
import './qpath-player.css'

// /explore (named Q-Path until 2026-11-04): the visual course for a complete
// beginner. Not the AICTE curriculum (that is /learn).
//
// One page, drawn as a roadmap (2026-11-06). From the top:
//   - the hero: the title, a drawn qubit arrow (the figure chapter 1 opens
//     on), and the "what next" band naming the next chapter, the page's one
//     primary action, on the same inverted ground /learn and /projects use;
//   - the route bar: the six units and the fork as stations on one line,
//     sticky, each a jump to its station below, the one in view marked;
//   - the spine: a road down the middle (a recessed bed with a dashed centre
//     line, lit in the accent as far as the reader has walked) with a station
//     per unit and its chapters branching off it, left and right in turn; on
//     a phone the road runs down the left and every chapter sits to its right;
//   - the fork: six signposts, one per path. The reader picks one and that
//     path continues the same road below as a station of its own (five
//     stops and the course it ends at), so the page stays one road from top
//     to bottom instead of fanning out into six. The pick is kept in this
//     browser (`chosenPath`); until one is made, a path already begun stands
//     in for it.
// Every piece of road is a `Seg`: a bed drawn by ::before and a lit stripe by
// ::after, which scales in once on load (the page's one motion) in chapter
// order, so a returning reader watches the road fill to where they are.

const FORK_ID = 'paths'

function readProgress() {
  const map = new Map()
  for (const c of [...QPATH_CHAPTERS, ...QPATH_TRACKS.flatMap((t) => t.chapters)]) map.set(c.id, chapterProgress(c.id))
  return map
}

const trackBegun = (t, progress) => t.chapters.some((c) => progress.get(c.id).done || progress.get(c.id).step > 0)

/**
 * The path the page draws under the fork: the one the reader picked, else
 * the first one they have begun, else none.
 */
function pathInUse(progress, chosen) {
  return QPATH_TRACKS.find((t) => t.id === chosen) || QPATH_TRACKS.find((t) => trackBegun(t, progress)) || null
}

/** The chapter the band names, or null when there is nothing obvious. */
function nextUp(progress, track) {
  const spineNext = QPATH_CHAPTERS.find((c) => !progress.get(c.id).done)
  if (spineNext) return spineNext
  if (track) {
    const next = track.chapters.find((c) => !progress.get(c.id).done)
    if (next) return next
  }
  for (const t of QPATH_TRACKS) {
    const next = t.chapters.find((c) => !progress.get(c.id).done)
    if (trackBegun(t, progress) && next) return next
  }
  return null
}

function hours(minutes) {
  if (minutes < 60) return `${minutes} min`
  const h = Math.round(minutes / 30) / 2
  return `${h} ${h === 1 ? 'hour' : 'hours'}`
}

const stationId = (id) => `qph-station-${id}`

/** Scroll a station into view and put focus on its heading. */
function jumpTo(id) {
  const el = document.getElementById(stationId(id))
  if (!el) return
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView?.({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
  el.querySelector('h2')?.focus({ preventScroll: true })
}

export default function QPathHome() {
  const [progress] = useState(readProgress)
  const [chosen, setChosen] = useState(chosenPath)
  const track = pathInUse(progress, chosen)
  const next = nextUp(progress, track)
  const doneCount = QPATH_CHAPTERS.filter((c) => progress.get(c.id).done).length
  const spineDone = doneCount === QPATH_CHAPTERS.length
  const totalMinutes = QPATH_CHAPTERS.reduce((sum, c) => sum + c.minutes, 0)
  const leftMinutes = QPATH_CHAPTERS.filter((c) => !progress.get(c.id).done).reduce((sum, c) => sum + c.minutes, 0)

  const inView = useStationInView()

  return (
    <div className="qph">
      <header className="qph-hero">
        <div className="qph-hero-text">
          <h1 className="qph-title">Quantum, from zero.</h1>
          <p className="qph-standfirst">
            A visual road for complete beginners: short chapters, one idea per screen, no maths needed to start.
            Six units and {QPATH_CHAPTERS.length} chapters, about {hours(totalMinutes)} in all, then the road forks
            into {QPATH_TRACKS.length} paths.
          </p>
        </div>
        <HeroFigure />
        <NextBand next={next} progress={progress} doneCount={doneCount} leftMinutes={leftMinutes} track={track} />
      </header>

      <RouteBar progress={progress} inView={inView} spineDone={spineDone} track={track} />

      <ol className="qph-map" aria-label="The road">
        {QPATH_UNITS.map((u, i) => (
          <Station key={u.id} unit={u} progress={progress} next={next} first={i === 0} />
        ))}
      </ol>

      <Fork
        progress={progress}
        spineDone={spineDone}
        track={track}
        next={next}
        onChoose={(id) => {
          choosePath(id)
          setChosen(id)
          // Tell a keyboard or screen-reader user the road went on below.
          requestAnimationFrame(() => document.getElementById(stationId(id))?.querySelector('h2')?.focus({ preventScroll: true }))
        }}
      />
    </div>
  )
}

/** Which station is in view, for the route bar. Without an observer, none. */
function useStationInView() {
  const [id, setId] = useState(null)
  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return undefined
    const ids = [...QPATH_UNITS.map((u) => u.id), FORK_ID]
    const seen = new Map()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.dataset.station, e.isIntersecting)
        const first = ids.find((x) => seen.get(x))
        if (first) setId(first)
      },
      { rootMargin: '-30% 0px -60% 0px' },
    )
    for (const x of ids) {
      const el = document.getElementById(stationId(x))
      if (el) io.observe(el)
    }
    return () => io.disconnect()
  }, [])
  return id
}

/**
 * The qubit of chapter 1: an arrow on a half circle, its two shadows on the
 * axes. Drawn as the dial draws it (|0> along the axis, |1> straight up),
 * at 35 degrees, so the hero opens on the thing the course is about.
 */
function HeroFigure() {
  const O = { x: 36, y: 150 }
  const R = 120
  const phi = (35 * Math.PI) / 180
  const tip = { x: O.x + R * Math.cos(phi), y: O.y - R * Math.sin(phi) }
  const ticks = [-60, -30, 0, 30, 60, 90].map((d) => {
    const a = (d * Math.PI) / 180
    return { x1: O.x + (R + 4) * Math.cos(a), y1: O.y - (R + 4) * Math.sin(a), x2: O.x + (R + 12) * Math.cos(a), y2: O.y - (R + 12) * Math.sin(a) }
  })
  return (
    <svg className="qph-figure" viewBox="0 0 200 300" aria-hidden="true" focusable="false">
      <path className="qph-fig-rim" d={`M${O.x} ${O.y + R} A${R} ${R} 0 0 0 ${O.x} ${O.y - R}`} />
      {ticks.map((t, i) => (
        <line key={i} className="qph-fig-tick" x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} />
      ))}
      <line className="qph-fig-axis" x1={O.x} y1={O.y - R - 16} x2={O.x} y2={O.y + R + 16} />
      <line className="qph-fig-shadow-zero" x1={O.x} y1={O.y} x2={tip.x} y2={O.y} />
      <line className="qph-fig-shadow-one" x1={O.x} y1={O.y} x2={O.x} y2={tip.y} />
      <line className="qph-fig-drop" x1={tip.x} y1={tip.y} x2={tip.x} y2={O.y} />
      <line className="qph-fig-drop" x1={tip.x} y1={tip.y} x2={O.x} y2={tip.y} />
      <line className="qph-fig-arrow" x1={O.x} y1={O.y} x2={tip.x} y2={tip.y} />
      <circle className="qph-fig-head" cx={tip.x} cy={tip.y} r="6" />
      <circle className="qph-fig-pivot" cx={O.x} cy={O.y} r="4" />
      <text className="qph-fig-label qph-fig-zero" x={O.x + R + 18} y={O.y + 5}>0</text>
      <text className="qph-fig-label qph-fig-one" x={O.x + 10} y={O.y - R - 22}>1</text>
    </svg>
  )
}

function Tick({ size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path d="M5 12.5 L10 17.5 L19 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ForkGlyph({ size = 20 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path
        d="M12 22V13M12 13C12 9 5 9 5 3M12 13C12 9 19 9 19 3M12 13V3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * A piece of road: `lit` is 'full', 'half' (to the marker on it) or 'none';
 * `i` orders the draw-in on load (chapter index, so the road fills downward).
 */
function Seg({ lit = 'none', i = 0, className = '' }) {
  return <span className={`qph-seg${className ? ` ${className}` : ''}`} data-lit={lit} style={{ '--i': i }} aria-hidden="true" />
}

/**
 * The route bar: every unit and the fork as a station on one line. Each is a
 * link to its station below; the walked part of the line is lit.
 */
function RouteBar({ progress, inView, spineDone, track }) {
  const go = (e, id) => {
    e.preventDefault()
    jumpTo(id)
  }
  return (
    <nav className="qph-route" aria-label="Jump to a unit">
      <ol>
        {QPATH_UNITS.map((u) => {
          const chapters = chaptersInUnit(u.id)
          const done = chapters.filter((c) => progress.get(c.id).done).length
          const complete = done === chapters.length
          const state = complete ? ' is-done' : done > 0 ? ' is-started' : ''
          return (
            <li key={u.id} className={`qph-route-stop${state}${inView === u.id ? ' is-here' : ''}`}>
              <a
                href={`#${stationId(u.id)}`}
                onClick={(e) => go(e, u.id)}
                aria-current={inView === u.id ? 'location' : undefined}
                aria-label={`Unit ${u.number}: ${u.title}, ${done} of ${chapters.length} chapters done`}
              >
                <span className="qph-route-dot" aria-hidden="true">{complete ? <Tick size={14} /> : u.number}</span>
                <span className="qph-route-name" aria-hidden="true">{u.title}</span>
                <span className="qph-route-count" aria-hidden="true">{done} of {chapters.length}</span>
              </a>
            </li>
          )
        })}
        <li className={`qph-route-stop is-fork${spineDone ? ' is-done' : ''}${inView === FORK_ID ? ' is-here' : ''}`}>
          <a
            href={`#${stationId(FORK_ID)}`}
            onClick={(e) => go(e, FORK_ID)}
            aria-current={inView === FORK_ID ? 'location' : undefined}
            aria-label={track ? `Your path: ${track.title}` : `Choose your path, ${QPATH_TRACKS.length} paths`}
          >
            <span className="qph-route-dot" aria-hidden="true"><ForkGlyph size={14} /></span>
            <span className="qph-route-name" aria-hidden="true">{track ? 'Your path' : 'Choose a path'}</span>
            <span className="qph-route-count" aria-hidden="true">{track ? track.title : `${QPATH_TRACKS.length} paths`}</span>
          </a>
        </li>
      </ol>
    </nav>
  )
}

/** One unit: a station on the road, then its chapters branching off it. */
function Station({ unit, progress, next, first }) {
  const chapters = chaptersInUnit(unit.id)
  const done = chapters.filter((c) => progress.get(c.id).done).length
  const complete = done === chapters.length
  const offset = QPATH_CHAPTERS.indexOf(chapters[0])
  const reached = QPATH_CHAPTERS.slice(0, offset).every((c) => progress.get(c.id).done)
  const minutes = chapters.reduce((sum, c) => sum + c.minutes, 0)

  return (
    <li
      className={`qph-station${complete ? ' is-done' : ''}${reached ? ' is-reached' : ''}${first ? ' is-first' : ''}`}
      id={stationId(unit.id)}
      data-station={unit.id}
    >
      <header className="qph-station-head">
        {!first && <Seg lit={reached ? 'full' : 'none'} i={offset} className="qph-seg-in" />}
        <Seg lit={reached ? 'full' : 'none'} i={offset} className="qph-seg-out" />
        <span className="qph-station-mark" aria-hidden="true">{complete ? <Tick size={26} /> : unit.number}</span>
        <h2 className="qph-station-title" tabIndex={-1}>
          <span className="qph-station-unit">Unit {unit.number}</span>
          {unit.title}
        </h2>
        <p className="qph-station-blurb">{unit.blurb}</p>
        <p className="qph-station-count">
          <span className="qph-ticks" aria-hidden="true">
            {chapters.map((c) => (
              <i key={c.id} className={progress.get(c.id).done ? 'is-done' : ''} />
            ))}
          </span>
          {complete
            ? `All ${chapters.length} chapters done`
            : done > 0
              ? `${done} of ${chapters.length} chapters done`
              : `${chapters.length} chapters, ${hours(minutes)}`}
        </p>
      </header>

      <ol className="qph-stops">
        {chapters.map((c, i) => (
          <Stop
            key={c.id}
            chapter={c}
            progress={progress.get(c.id)}
            current={c === next}
            index={offset + i}
            side={(offset + i) % 2 === 0 ? 'left' : 'right'}
          />
        ))}
      </ol>
    </li>
  )
}

function Stop({ chapter: c, progress, current, index, side, label = `chapter ${c.number}` }) {
  const action = progress.done ? 'Play again' : progress.step > 0 ? 'Resume' : 'Start'
  const state = progress.done ? ' is-done' : current ? ' is-next' : progress.step > 0 ? ' is-started' : ''
  return (
    <li className={`qph-stop is-${side}${state}`} style={{ '--i': index }}>
      <Seg lit={progress.done ? 'full' : current ? 'half' : 'none'} i={index} className="qph-seg-stop" />
      <span className="qph-stop-dot" aria-hidden="true">{progress.done ? <Tick size={16} /> : c.number}</span>
      <Link to={`/explore/${c.id}`} className="qph-card" aria-label={`${action}: ${label}, ${c.title}`}>
        <span className="qph-name">{c.title}</span>
        <span className="qph-blurb">{c.blurb}</span>
        <span className="qph-card-foot">
          <span className="qph-card-time">{c.minutes} min</span>
          {progress.done && <span className="sr-only">(complete)</span>}
          {!progress.done && progress.step > 0 && !current && <span className="qph-tag">On step {progress.step + 1}</span>}
          {current && <span className="qph-tag is-here">{action === 'Start' ? 'You are here' : `Resume on step ${progress.step + 1}`}</span>}
          <span className="qph-card-go">{action}</span>
        </span>
      </Link>
    </li>
  )
}

/** The "what next" band: the one primary action on the page. */
function NextBand({ next, progress, doneCount, leftMinutes, track }) {
  const total = QPATH_CHAPTERS.length
  const spineDone = doneCount === total
  const meter = doneCount > 0 && (
    <div className="qph-progress">
      <p className="qph-progress-text">
        {doneCount} of {total} chapters done
        {!spineDone ? `, about ${hours(leftMinutes)} left on the core road` : ''}
      </p>
      <div
        className="qph-meter"
        role="progressbar"
        aria-label="Chapters done"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={doneCount}
      >
        <span style={{ transform: `scaleX(${doneCount / total})` }} />
      </div>
    </div>
  )

  if (!next) {
    const pathDone = Boolean(track) && track.chapters.every((c) => progress.get(c.id).done)
    return (
      <section className="qph-next" aria-label="Where you are">
        <div className="qph-next-text">
          <p className="qph-next-title">{pathDone ? 'Path done' : 'Choose a path'}</p>
          <p className="qph-next-meta">
            {pathDone
              ? `You finished ${track.title}. Pick another path, or go deeper in its course.`
              : `The core road is done. ${QPATH_TRACKS.length} paths, five chapters each, every one ending at a full course.`}
          </p>
          {meter}
        </div>
        <a
          href={`#${stationId(FORK_ID)}`}
          className="qph-next-go"
          onClick={(e) => {
            e.preventDefault()
            jumpTo(FORK_ID)
          }}
        >
          {pathDone ? 'Pick another path' : 'See the paths'}
        </a>
      </section>
    )
  }

  const p = progress.get(next.id)
  const started = p.step > 0
  const fresh = doneCount === 0 && !started && !trackOf(next)
  const where = trackOf(next) ? chapterLabel(next) : `Chapter ${next.number} of ${total}, unit ${unitOf(next)?.number}`
  const action = fresh ? 'Start chapter 1' : started ? 'Resume' : 'Continue'
  const lead = fresh ? 'Start here.' : started ? `You stopped on step ${p.step + 1}.` : 'Up next.'

  return (
    <section className="qph-next" aria-label="Where you are">
      <div className="qph-next-text">
        <p className="qph-next-title">{next.title}</p>
        <p className="qph-next-meta">
          {lead} {where}, {next.minutes} minutes.
        </p>
        {meter}
      </div>
      <Link to={`/explore/${next.id}`} className="qph-next-go" aria-label={`${action}: ${next.title}`}>
        {action}
      </Link>
    </section>
  )
}

/**
 * The end of the spine: the road forks. Six signposts, and the one the
 * reader picks continues the road below as a station of its own, so the
 * page stays one road from top to bottom.
 */
function Fork({ progress, spineDone, track, next, onChoose }) {
  return (
    <section
      className={`qph-fork${spineDone ? ' is-reached' : ''}${track ? ' has-path' : ''}`}
      id={stationId(FORK_ID)}
      data-station={FORK_ID}
      aria-labelledby="qph-fork-title"
    >
      <header className="qph-station-head qph-fork-head">
        <Seg lit={spineDone ? 'full' : 'none'} i={QPATH_CHAPTERS.length} className="qph-seg-in" />
        <span className="qph-station-mark qph-fork-mark" aria-hidden="true"><ForkGlyph size={26} /></span>
        <h2 className="qph-station-title" id="qph-fork-title" tabIndex={-1}>
          <span className="qph-station-unit">After unit {QPATH_UNITS.length}</span>
          The road forks. Choose your path.
        </h2>
        <p className="qph-station-blurb">
          {spineDone
            ? 'You have the whole picture. Each path is five short chapters and ends at the course that goes deeper. Pick one and the road goes on below.'
            : 'Each path is five short chapters and ends at the course that goes deeper. They make most sense after unit 6, but you can pick one now and look ahead.'}
        </p>
      </header>

      <div className="qph-signs" role="group" aria-label="Paths">
        {QPATH_TRACKS.map((t) => {
          const minutes = t.chapters.reduce((sum, c) => sum + c.minutes, 0)
          const done = t.chapters.filter((c) => progress.get(c.id).done).length
          const complete = done === t.chapters.length
          const begun = trackBegun(t, progress)
          const picked = t === track
          const state = `${complete ? ' is-done' : begun ? ' is-started' : ''}${picked ? ' is-chosen' : ''}`
          return (
            <button
              key={t.id}
              type="button"
              className={`qph-sign${state}`}
              aria-pressed={picked}
              onClick={() => onChoose(t.id)}
            >
              <Seg lit={begun ? 'full' : 'none'} i={QPATH_CHAPTERS.length} className="qph-seg-drop" />
              {picked && <Seg lit={begun ? 'full' : 'none'} i={QPATH_CHAPTERS.length} className="qph-seg-join" />}
              <span className="qph-sign-post" aria-hidden="true">{complete ? <Tick size={14} /> : null}</span>
              <span className="qph-sign-title">{t.title}</span>
              <span className="qph-sign-blurb">{t.blurb}</span>
              <span className="qph-sign-meta">
                {complete ? 'All five done' : done > 0 ? `${done} of ${t.chapters.length} done` : `${t.chapters.length} chapters, ${hours(minutes)}`}
                {picked && <span className="sr-only"> (your path)</span>}
              </span>
            </button>
          )
        })}
      </div>

      {track ? (
        <PathStation track={track} progress={progress} next={next} />
      ) : (
        <p className="qph-fork-hint">Pick a path and the road carries on below it.</p>
      )}
    </section>
  )
}

/**
 * The chosen path, drawn exactly like a unit: a station on the road, its
 * five chapters branching off, then the post where it hands over to a
 * course on /learn.
 */
function PathStation({ track, progress, next }) {
  const course = COURSES.find((c) => c.key === track.leadsTo)
  const chapters = track.chapters
  const done = chapters.filter((c) => progress.get(c.id).done).length
  const complete = done === chapters.length
  const begun = trackBegun(track, progress)
  const minutes = chapters.reduce((sum, c) => sum + c.minutes, 0)
  const base = QPATH_CHAPTERS.length + 1

  return (
    <div
      className={`qph-path${complete ? ' is-done' : ''}${begun ? ' is-reached' : ''}`}
      id={stationId(track.id)}
      data-path={track.id}
    >
      <header className="qph-station-head">
        <Seg lit={begun ? 'full' : 'none'} i={base} className="qph-seg-in" />
        <Seg lit={begun ? 'full' : 'none'} i={base} className="qph-seg-out" />
        <span className="qph-station-mark" aria-hidden="true">{complete ? <Tick size={26} /> : <FlagGlyph size={26} />}</span>
        <h2 className="qph-station-title" tabIndex={-1}>
          <span className="qph-station-unit">Your path</span>
          {track.title}
        </h2>
        <p className="qph-station-blurb">{track.blurb}</p>
        <p className="qph-station-count">
          <span className="qph-ticks" aria-hidden="true">
            {chapters.map((c) => (
              <i key={c.id} className={progress.get(c.id).done ? 'is-done' : ''} />
            ))}
          </span>
          {complete
            ? `All ${chapters.length} chapters done`
            : done > 0
              ? `${done} of ${chapters.length} chapters done`
              : `${chapters.length} chapters, ${hours(minutes)}`}
        </p>
      </header>

      <ol className="qph-stops">
        {chapters.map((c, i) => (
          <Stop
            key={c.id}
            chapter={c}
            progress={progress.get(c.id)}
            current={c === next}
            index={base + i}
            side={i % 2 === 0 ? 'left' : 'right'}
            label={chapterLabel(c)}
          />
        ))}
      </ol>

      {course && (
        <p className="qph-path-end">
          <Seg lit={complete ? 'full' : 'none'} i={base + chapters.length} className="qph-seg-in" />
          <span className="qph-path-end-mark" aria-hidden="true" />
          <Link to={`/learn?course=${course.key}`} className="qph-path-end-link">
            <span className="qph-path-end-label">Then go deeper in</span>
            <span className="qph-path-end-name">{course.short}</span>
          </Link>
        </p>
      )}
    </div>
  )
}

function FlagGlyph({ size = 20 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path d="M6 21V4M6 4h11l-3 4 3 4H6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
