import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { CONCEPT_MAPS } from '../lib/conceptMap.js'
import { getCompletedLessons, getProgressDB } from '../lib/progress.js'
import { isLessonFree } from '../lib/access.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import ConceptMap from '../components/ConceptMap.jsx'
import './Learn.css'

/**
 * Learn — the curriculum, drawn as four concept maps.
 *
 * The page has been a marketplace of stock-photo cards and then a numbered
 * syllabus. Both had the same flaw: a list encodes exactly one relationship
 * between lessons, "this one comes after that one", which is the least
 * interesting thing about the material. The reason to read Measurement after
 * Superposition is not that it is item four; it is that superposition is the
 * thing measurement destroys. Grover and Deutsch–Jozsa are worth reading near
 * each other because they are the same oracle trick twice. None of that fits
 * in an ordered list, and all of it fits in a map.
 *
 * So each level is now a radial figure — the level's core object at the
 * centre, its lessons in orbit, the relationships drawn between them and
 * spelled out on hover. The clockwise order from twelve o'clock is still the
 * curriculum order, so nothing is lost by dropping the numbering to a small
 * mark on each node.
 *
 * The map is also the *only* navigation now: the track rail that used to sit
 * down the left of every learning page is gone. Two navigations for one
 * hierarchy meant the map could never be more than a decorative restatement of
 * the sidebar, and the sidebar always won because it was on every page.
 */

const reveal = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
}

// Editorial matter that is about the *level* rather than about any lesson in
// it. The scope and prerequisite lines live next to the map data in
// lib/conceptMap.js, since they describe the same thing the map does; only the
// level's number, name and call to action are here.
const PARTS = {
  beginner:     { part: '1', name: 'Beginner',     cta: 'Begin Level 1' },
  intermediate: { part: '2', name: 'Intermediate', cta: 'Begin Level 2' },
  advance:      { part: '3', name: 'Advanced',     cta: 'Begin Level 3' },
  research:     { part: '4', name: 'Research',     cta: 'Begin Research' },
}

function Part({ map, index, completed, user }) {
  const { track } = map
  const meta = PARTS[track.key]
  const TrackIcon = track.icon
  const first = track.lessons[0]

  // Count only what this visitor can actually open, and clamp both halves of
  // the ratio to the same set — the old sidebar counted the whole track, which
  // showed "5/5" beside two padlocked lessons.
  const reachable = track.lessons.filter((l) => user || isLessonFree(l.id))
  const done = reachable.filter((l) => completed.has(l.id)).length

  return (
    <Motion.section
      className="atlas-part"
      style={{ '--_part-color': track.color, '--_part-rgb': track.rgb }}
      aria-label={`Level ${meta.part}, ${meta.name}`}
      {...reveal}
      transition={{ ...reveal.transition, delay: index * 0.05 }}
    >
      <header className="atlas-part-head">
        <span className="atlas-part-icon" aria-hidden="true">
          <TrackIcon size={17} />
        </span>
        <span className="atlas-part-number">Level {meta.part}</span>
        <h2 className="atlas-part-title">
          {meta.name}
          <span className="atlas-part-topic">{track.topic}</span>
        </h2>
        <span className="atlas-part-count">
          {done > 0 ? `${done}/${reachable.length} read` : `${track.lessons.length} lessons`}
        </span>
      </header>

      <div className="atlas-part-intro">
        <p className="atlas-scope">{map.scope}</p>
        <div className="atlas-part-aside">
          <p className="atlas-prereq">
            <span>Assumes</span>
            {map.prereq}
          </p>
          <Link
            to={`${track.linkPrefix}${first.id}${track.suffix || ''}`}
            className="atlas-begin"
          >
            {meta.cta} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Wide figures scroll inside their own frame rather than forcing the
          page sideways — a 1400-unit map does not fit a phone, and shrinking
          it until it does makes every label unreadable. */}
      <div className="atlas-map-frame">
        <ConceptMap map={map} completed={completed} user={user} />
      </div>
    </Motion.section>
  )
}

export default function Learn() {
  const user = useSessionUser()
  const userId = user?.id
  const [completed, setCompleted] = useState(() => getCompletedLessons())
  const total = CONCEPT_MAPS.reduce((n, m) => n + m.nodes.length, 0)

  // Progress comes from the DB when signed in, otherwise from localStorage,
  // which is the same external store the rest of the app reads.
  useEffect(() => {
    if (userId) {
      getProgressDB().then(setCompleted)
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCompleted(getCompletedLessons())
    }
  }, [userId])

  return (
    <div className="atlas-page">
      {/* ── Masthead ── */}
      <header className="atlas-masthead">
        <div className="atlas-masthead-top">
          <div>
            <p className="atlas-eyebrow">Curriculum</p>
            <h1 className="atlas-title">
              Four maps, not four lists
            </h1>
          </div>
          <p className="atlas-standfirst">
            {total} lessons across four levels, drawn as what they actually are:
            a small number of ideas with a lot of edges between them. Each level
            is one figure — its central object in the middle, its lessons in
            orbit, and the relationships that make the order worth following.
            Start anywhere you like; the map will show you what it leans on.
          </p>
        </div>

        {/* The key. A figure that encodes two different things in position has
            to say so once, in words, or the encoding is a private joke. */}
        <dl className="atlas-key" aria-label="How to read these maps">
          <div>
            <dt>Centre</dt>
            <dd>The one object the level is about.</dd>
          </div>
          <div>
            <dt>Inner ring</dt>
            <dd>Lessons directly about it, drawn spoked to the centre.</dd>
          </div>
          <div>
            <dt>Outer ring</dt>
            <dd>Lessons about what that object makes possible.</dd>
          </div>
          <div>
            <dt>Lines</dt>
            <dd>A relationship. Point at a topic to read what each one says.</dd>
          </div>
          <div>
            <dt>Clockwise</dt>
            <dd>From the top, the order the lessons were written in.</dd>
          </div>
        </dl>
      </header>

      {/* ── The maps ── */}
      <div className="atlas-parts">
        {CONCEPT_MAPS.map((map, i) => (
          <Part key={map.track.key} map={map} index={i} completed={completed} user={user} />
        ))}
      </div>

      {/* ── Colophon ── */}
      <Motion.section className="atlas-colophon" {...reveal}>
        <div>
          <h2>Once the reading runs out</h2>
          <p>
            The maps cover what there is to read. The practicals reproduce a
            published result apiece, and the workbench — sandbox, notebook,
            compiler — is where you check any of this against a circuit that
            actually runs.
          </p>
        </div>
        <nav className="atlas-colophon-links" aria-label="Elsewhere">
          <Link to="/projects">Practicals</Link>
          <Link to="/tools">Tools</Link>
        </nav>
      </Motion.section>
    </div>
  )
}
