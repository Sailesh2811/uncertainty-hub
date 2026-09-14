import { createElement, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, BookOpen, Check, FlaskConical, Lock, ListChecks } from 'lucide-react'
import { TRACKS } from '../lib/lessons.js'
import { isLessonFree } from '../lib/access.js'
import { curriculumProgress } from '../lib/curriculum.js'
import { getCompletedLessons, getProgressDB, PASS_MARK } from '../lib/progress.js'
import { lessonIcon } from '../lib/lessonIcons.js'
import { LEVELS, LESSON_BLURBS } from '../lib/learningPath.js'
import { useSessionUser } from '../lib/useSessionUser.js'
import './Learn.css'

/**
 * Learn — the course, in the order a reader meets it.
 *
 * The page answers three questions, top to bottom, and each has one place:
 *
 *   1. What do I do now?   The next-lesson panel. One button, chosen from
 *                          progress, so a first visit and a return visit both
 *                          open on an action rather than on a figure to decode.
 *   2. How does it work?   Three steps: read, try the lab, pass the check.
 *   3. What is in it?      A level picker and that level's lessons as a list,
 *                          each with a plain line and its state.
 *
 * It replaced the atlas (four level columns with relation curves, crossing
 * captions, a hover readout, a key and a jump rail). The atlas said a great
 * deal about how topics relate, but a reader arriving for the first time had
 * to learn to read the figure before it told them where to click, and it
 * offered five competing ways in. The relations are still true; they now live
 * in the lessons, which is where a reader is ready for them.
 *
 * The open level lives in `?level=`, so a level can be linked to. Without it
 * the page opens on the level that holds the reader's next lesson.
 */

const LEVEL_KEYS = new Set(TRACKS.map((t) => t.key))
const PASS_PERCENT = Math.round(PASS_MARK * 100)
const lessonHref = (track, id) => `${track.linkPrefix}${id}${track.suffix || ''}`

export default function Learn() {
  const user = useSessionUser()
  const userId = user?.id
  const [completed, setCompleted] = useState(() => getCompletedLessons())
  const [params, setParams] = useSearchParams()
  const levelsRef = useRef(null)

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

  const progress = curriculumProgress(completed, { signedIn: Boolean(user) })
  const raw = params.get('level')
  const levelKey = raw && LEVEL_KEYS.has(raw) ? raw : progress.next?.track.key ?? TRACKS[0].key
  const track = TRACKS.find((t) => t.key === levelKey)

  const openLevel = (key, { scroll = false } = {}) => {
    setParams({ level: key }, { replace: true })
    if (scroll) levelsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="learn-page">
      <header className="learn-masthead">
        <div className="learn-masthead-top">
          <div>
            <p className="learn-eyebrow">Learn</p>
            <h1 className="learn-title">Learn quantum computing, one level at a time</h1>
          </div>
          <p className="learn-standfirst">
            {progress.total} lessons in four levels take you from your first qubit
            to open research questions. Go in order, one lesson at a time. Each
            one explains an idea, lets you try it in a simulator and checks that
            it made sense.
          </p>
        </div>
      </header>

      <NextStep progress={progress} user={user} />

      <section className="learn-how" aria-labelledby="learn-how-title">
        <h2 id="learn-how-title" className="learn-section-cap">How each lesson works</h2>
        <ol className="learn-steps">
          <li>
            <span className="learn-step-icon" aria-hidden="true"><BookOpen size={18} /></span>
            <span className="learn-step-num">Step 1</span>
            <strong>Read the idea</strong>
            <span>Short sections with figures and the maths you need, explained as you go.</span>
          </li>
          <li>
            <span className="learn-step-icon" aria-hidden="true"><FlaskConical size={18} /></span>
            <span className="learn-step-num">Step 2</span>
            <strong>Try it in the lab</strong>
            <span>Change the circuit or the settings and watch the quantum state respond.</span>
          </li>
          <li>
            <span className="learn-step-icon" aria-hidden="true"><ListChecks size={18} /></span>
            <span className="learn-step-num">Step 3</span>
            <strong>Pass the check</strong>
            <span>
              Score {PASS_PERCENT}% or more to complete the lesson. Research lessons
              have no quiz: they complete when you read to the end.
            </span>
          </li>
        </ol>
      </section>

      <section className="learn-levels" ref={levelsRef} aria-labelledby="learn-levels-title">
        <h2 id="learn-levels-title" className="learn-section-cap">Choose a level</h2>

        <div className="learn-level-picker" role="group" aria-label="Levels">
          {TRACKS.map((t) => {
            const level = LEVELS[t.key]
            const reachable = t.lessons.filter((l) => user || isLessonFree(l.id))
            const done = reachable.filter((l) => completed.has(l.id)).length
            const active = t.key === levelKey
            return (
              <button
                key={t.key}
                type="button"
                className={`learn-level-tab${active ? ' is-active' : ''}`}
                style={{ '--_track-color': t.color, '--_track-rgb': t.rgb }}
                aria-pressed={active}
                onClick={() => openLevel(t.key)}
              >
                <span className="learn-level-tab-num">Level {level.part} · {level.name}</span>
                <span className="learn-level-tab-title">{level.title}</span>
                <span className="learn-level-tab-meta">
                  {done === reachable.length && done > 0 ? (
                    <><Check size={12} aria-hidden="true" /> Complete</>
                  ) : (
                    `${done} of ${t.lessons.length} complete`
                  )}
                </span>
              </button>
            )
          })}
        </div>

        <LevelPanel
          key={track.key}
          track={track}
          completed={completed}
          user={user}
          onNextLevel={(key) => openLevel(key, { scroll: true })}
        />
      </section>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   WHAT TO DO NOW
═══════════════════════════════════════════════════════════════════════ */

/**
 * The one action the page leads with. The verb comes from state: a fresh
 * reader is told to start, a returning one to continue and which lesson, a
 * signed-out reader who has used up the free lessons is sent to sign in, and
 * someone who has finished everything is sent to build.
 */
function NextStep({ progress, user }) {
  const { done, reachable, total, lockedAhead, next } = progress
  const pct = reachable ? Math.round((done / reachable) * 100) : 0

  let cap, title, blurb, meta, action, to
  if (next) {
    const level = LEVELS[next.track.key]
    const index = next.track.lessons.findIndex((l) => l.id === next.id)
    cap = done === 0 ? 'Start here' : 'Your next lesson'
    title = next.label
    blurb = LESSON_BLURBS[next.id]
    meta = `Level ${level.part} · ${level.name} · Lesson ${index + 1} of ${next.track.lessons.length}`
    action = done === 0 ? 'Start the first lesson' : 'Continue learning'
    to = lessonHref(next.track, next.id)
  } else if (lockedAhead > 0) {
    cap = 'Free lessons complete'
    title = 'Sign in to keep going'
    blurb = `You have completed every free lesson. Sign in to unlock the other ${lockedAhead} and save your progress.`
    action = 'Sign in'
    to = '/login'
  } else {
    cap = 'Course complete'
    title = 'You finished all the lessons'
    blurb = 'Now put it to work. Rebuild a published result in a guided project.'
    action = 'Build a project'
    to = '/projects'
  }

  return (
    <section className="learn-next" aria-labelledby="learn-next-title">
      <div className="learn-next-main">
        <p className="learn-next-cap">{cap}</p>
        <h2 id="learn-next-title" className="learn-next-title">{title}</h2>
        {meta && <p className="learn-next-meta">{meta}</p>}
        {blurb && <p className="learn-next-blurb">{blurb}</p>}
        <div className="learn-next-actions">
          <Link to={to} className="learn-btn learn-btn--primary">
            {action} <ArrowRight size={15} aria-hidden="true" />
          </Link>
          {!user && next && (
            <Link to="/login" className="learn-btn learn-btn--quiet">Sign in to save progress</Link>
          )}
        </div>
      </div>

      <div className="learn-next-progress">
        <p className="learn-next-cap">Your progress</p>
        <p className="learn-next-count">
          <strong>{done}</strong> of {reachable} lessons complete
        </p>
        <span
          className="learn-meter"
          role="progressbar"
          aria-valuenow={done}
          aria-valuemin={0}
          aria-valuemax={reachable}
          aria-label={`${done} of ${reachable} lessons complete`}
        >
          <span className="learn-meter-fill" style={{ width: `${pct}%` }} />
        </span>
        <p className="learn-next-note">
          {user
            ? 'Saved to your account, on every device.'
            : `The first lessons in every level are free. Sign in to unlock all ${total}.`}
        </p>
      </div>
    </section>
  )
}

/* ═══════════════════════════════════════════════════════════════════════
   ONE LEVEL
═══════════════════════════════════════════════════════════════════════ */

function LevelPanel({ track, completed, user, onNextLevel }) {
  const level = LEVELS[track.key]
  const position = TRACKS.indexOf(track)
  const following = TRACKS[position + 1]
  const reachable = track.lessons.filter((l) => user || isLessonFree(l.id))
  const upNext = reachable.find((l) => !completed.has(l.id))?.id

  return (
    <div
      className="learn-panel"
      style={{ '--_track-color': track.color, '--_track-rgb': track.rgb }}
    >
      <div className="learn-panel-head">
        <div>
          <p className="learn-panel-num">Level {level.part} · {level.name} · {track.lessons.length} lessons</p>
          <h3 className="learn-panel-title">{level.title}</h3>
          <p className="learn-panel-intro">{level.intro}</p>
        </div>
        <dl className="learn-panel-facts">
          <div>
            <dt>Before you start</dt>
            <dd>{level.needs}</dd>
          </div>
          <div>
            <dt>By the end</dt>
            <dd>{level.after}</dd>
          </div>
        </dl>
      </div>

      <ol className="learn-lessons">
        {track.lessons.map((lesson, i) => {
          const done = completed.has(lesson.id)
          const locked = !user && !isLessonFree(lesson.id)
          const next = lesson.id === upNext
          const state = done ? 'is-done' : locked ? 'is-locked' : next ? 'is-next' : ''
          return (
            <li key={lesson.id}>
              <Link
                to={locked ? '/login' : lessonHref(track, lesson.id)}
                className={`learn-lesson ${state}`}
                aria-label={
                  locked
                    ? `${lesson.label}, sign in to unlock`
                    : `${lesson.label}${done ? ', complete' : next ? ', up next' : ''}`
                }
              >
                <span className="learn-lesson-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="learn-lesson-mark" aria-hidden="true">
                  {/* createElement, not <Icon />: lessonIcon() picks the component
                      at render time, which the lint rule against components
                      created during render would otherwise flag. */}
                  {done ? <Check size={14} /> : locked ? <Lock size={13} /> : createElement(lessonIcon(lesson.id), { size: 15 })}
                </span>
                <span className="learn-lesson-text">
                  <span className="learn-lesson-title">{lesson.label}</span>
                  <span className="learn-lesson-blurb">{LESSON_BLURBS[lesson.id]}</span>
                </span>
                <span className="learn-lesson-state">
                  {done ? 'Complete' : locked ? 'Sign in' : next ? 'Up next' : isLessonFree(lesson.id) && !user ? 'Free' : ''}
                  <ArrowRight size={13} aria-hidden="true" />
                </span>
              </Link>
            </li>
          )
        })}
      </ol>

      <div className="learn-panel-foot">
        {following ? (
          <>
            <p>
              <span className="learn-panel-foot-cap">Up after this level</span>
              Level {LEVELS[following.key].part}: {LEVELS[following.key].title}
            </p>
            <button type="button" className="learn-btn learn-btn--quiet" onClick={() => onNextLevel(following.key)}>
              See Level {LEVELS[following.key].part} <ArrowRight size={14} aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <p>
              <span className="learn-panel-foot-cap">After the course</span>
              Rebuild real research results in a guided project.
            </p>
            <Link to="/projects" className="learn-btn learn-btn--quiet">
              Browse projects <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </>
        )}
      </div>
    </div>
  )
}
