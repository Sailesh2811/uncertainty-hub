import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion } from 'framer-motion'
import { CONCEPT_MAPS } from '../lib/conceptMap.js'
import { getCompletedLessons, getProgressDB } from '../lib/progress.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import Atlas from '../components/Atlas.jsx'
import './Learn.css'

/**
 * Learn — the curriculum, drawn as one continuous map.
 *
 * The page has been a marketplace of stock-photo cards, then a numbered
 * syllabus, then four concept maps stacked down a scroll, then those same
 * four maps as islands you opened one at a time. Each fix solved the one
 * before it and introduced its own: the islands finally let one figure show
 * how the levels relate, but hid three levels' worth of material behind a
 * click apiece, which is the opposite of what a mind map is for.
 *
 * So: one canvas, wider than the viewport, holding all four levels' radial
 * maps side by side in curriculum order, with a labelled crossing between
 * consecutive levels. Nothing is hidden — you move through it by scrolling,
 * the way you would move through an actual mind map pinned to a wall.
 *
 * A level can still be requested by key in the query string (?level=), which
 * scrolls it into view on arrival — a link written before this rewrite still
 * lands somewhere sensible.
 */

const reveal = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
}

const LEVEL_KEYS = new Set(CONCEPT_MAPS.map((m) => m.track.key))

export default function Learn() {
  const user = useSessionUser()
  const userId = user?.id
  const [completed, setCompleted] = useState(() => getCompletedLessons())
  const [params] = useSearchParams()
  const total = CONCEPT_MAPS.reduce((n, m) => n + m.nodes.length, 0)

  const raw = params.get('level')
  const focusLevel = raw && LEVEL_KEYS.has(raw) ? raw : null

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
      {/* ── Masthead ──
          Held to a reading measure while the map below runs full bleed. The
          page used to put both inside one 92rem column, which made the map a
          picture printed in an article; the map is the article. */}
      <header className="atlas-masthead atlas-measure">
        <div className="atlas-masthead-top">
          <div>
            <p className="atlas-eyebrow">Curriculum</p>
            <h1 className="atlas-title">One map, four levels</h1>
          </div>
          {/* Two sentences, and it stays two. Every line here is a line the
              map does not get, and the key below already defines the parts;
              a standfirst that repeats the key spends the first screen twice
              on the same explanation. */}
          <p className="atlas-standfirst">
            {total} lessons across four levels, drawn as what they actually
            are: a small number of ideas with a lot of edges between them.
            Each level is a column, each curve a relation between two of its
            lessons, and each crossing what one level buys you in the next.
          </p>
        </div>

        {/* The key. A figure that encodes two different things in position has
            to say so once, in words, or the encoding is a private joke — but
            it does not have to say so *before* the figure. Five definitions
            printed above the map pushed the map itself off the first screen,
            so the reader's opening view was a legend for something they could
            not yet see. Folded into a disclosure it is still one click away
            and still in the DOM for a screen reader, and the map opens on
            screen one, which is the only thing this page is for. */}
        <details className="atlas-key-fold">
          <summary>How to read this map</summary>
          <dl className="atlas-key">
            <div>
              <dt>Column</dt>
              <dd>One level. Left to right is the order to take them in.</dd>
            </div>
            <div>
              <dt>Core</dt>
              <dd>The one object a level is about, at the head of its column.</dd>
            </div>
            <div>
              <dt>Spine</dt>
              <dd>The line every lesson in that level hangs off.</dd>
            </div>
            <div>
              <dt>Curve</dt>
              <dd>A relation between two lessons. Point at one to read it.</dd>
            </div>
            <div>
              <dt>Crossing</dt>
              <dd>What the level before it leaves you able to do.</dd>
            </div>
          </dl>
        </details>
      </header>

      {/* ── The map ──
          No frame: the border, the inset background and the rounded corners
          made it a card sitting on the page, and the one thing this page has
          to say is that the map *is* the page. It spans the full width and
          takes the rest of the screen. */}
      <section className="atlas-stage">
        <Atlas completed={completed} user={user} focusLevel={focusLevel} />
      </section>

      {/* ── Colophon ── */}
      <Motion.section className="atlas-colophon atlas-measure" {...reveal}>
        <div>
          <h2>Once the reading runs out</h2>
          <p>
            The atlas covers what there is to read. The practicals reproduce a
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
