import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion, AnimatePresence } from 'framer-motion'
import { ARCHIPELAGO } from '../lib/conceptMap.js'
import { getCompletedLessons, getProgressDB } from '../lib/progress.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import Atlas, { AtlasBrief } from '../components/Atlas.jsx'
import './Learn.css'

/**
 * Learn — the curriculum, drawn as one atlas.
 *
 * The page has been a marketplace of stock-photo cards, then a numbered
 * syllabus, then four concept maps stacked down a scroll. The maps fixed the
 * real problem with a list: a list encodes exactly one relationship between
 * lessons, "this one comes after that one", which is the least interesting
 * thing about the material.
 *
 * What four maps could not fix is that they were four. A reader could see a
 * level and never the course, because no line could cross from one figure
 * into another, and the only statement about how Level 2 follows Level 1 was
 * that it was printed lower down. So the four maps are now four islands on
 * one surface, with a labelled crossing between consecutive levels, and
 * selecting an island expands it into the map that was already there.
 *
 * The selection lives in the query string rather than in component state.
 * That is what makes an open level a place: it can be linked to, and the
 * browser's back button closes it, which is what a reader who zoomed in
 * expects back to mean.
 */

const reveal = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
}

const ISLAND_KEYS = new Set(ARCHIPELAGO.islands.map((i) => i.key))

export default function Learn() {
  const user = useSessionUser()
  const userId = user?.id
  const [completed, setCompleted] = useState(() => getCompletedLessons())
  const [params, setParams] = useSearchParams()
  const total = ARCHIPELAGO.islands.reduce((n, i) => n + i.map.nodes.length, 0)

  // An unknown ?level= resolves to the sea rather than a blank figure, the
  // same way an unknown chapter page slug resolves to page 0.
  const raw = params.get('level')
  const selected = raw && ISLAND_KEYS.has(raw) ? raw : null
  const island = selected ? ARCHIPELAGO.islands.find((i) => i.key === selected) : null

  const select = useCallback(
    (key) => {
      const next = new URLSearchParams(params)
      if (key) next.set('level', key)
      else next.delete('level')
      // Opening a level is a navigation the reader can undo with Back;
      // closing it replaces, so Back does not walk them through every island
      // they looked at on the way.
      setParams(next, { replace: !key })
    },
    [params, setParams]
  )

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
            <h1 className="atlas-title">One atlas, four islands</h1>
          </div>
          <p className="atlas-standfirst">
            {total} lessons across four levels, drawn as what they actually are:
            a small number of ideas with a lot of edges between them. Each level
            is an island. Open one and it expands into its own map, with the
            level&apos;s central object in the middle and its lessons in orbit.
            The crossings between islands say what each level buys you in the
            next. Start anywhere you like.
          </p>
        </div>

        {/* The key. A figure that encodes two different things in position has
            to say so once, in words, or the encoding is a private joke. */}
        <dl className="atlas-key" aria-label="How to read the atlas">
          <div>
            <dt>Island</dt>
            <dd>One level. Select it to expand its map.</dd>
          </div>
          <div>
            <dt>Crossing</dt>
            <dd>What the level before it leaves you able to do.</dd>
          </div>
          <div>
            <dt>Centre</dt>
            <dd>The one object the open level is about.</dd>
          </div>
          <div>
            <dt>Inner ring</dt>
            <dd>Lessons directly about it, drawn spoked to the centre.</dd>
          </div>
          <div>
            <dt>Outer ring</dt>
            <dd>Lessons about what that object makes possible.</dd>
          </div>
        </dl>
      </header>

      {/* ── The atlas ── */}
      <Motion.section className="atlas-stage" {...reveal}>
        <AnimatePresence mode="wait">
          {island ? (
            <AtlasBrief
              key={island.key}
              island={island}
              completed={completed}
              user={user}
              onBack={() => select(null)}
            />
          ) : (
            <Motion.p
              key="sea"
              className="atlas-stage-hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              Four levels, drawn in the order they lean on each other. Select
              an island and it expands into that level&apos;s map of topics; the
              dotted crossings between them say what one level leaves you able
              to do in the next.
            </Motion.p>
          )}
        </AnimatePresence>

        {/* Below the width where the figure is legible it scrolls inside this
            box rather than pushing the page sideways: a 1400-unit surface does
            not fit a phone, and shrinking it until it does makes every label
            unreadable. */}
        <div className="atlas-map-frame">
          <Atlas completed={completed} user={user} selected={selected} onSelect={select} />
        </div>
      </Motion.section>

      {/* ── Colophon ── */}
      <Motion.section className="atlas-colophon" {...reveal}>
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
