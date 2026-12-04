import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { nextChapter as nextOf, chapterLabel } from '../../../lib/qpathChapters'
import { chapterProgress, markDone, saveStep } from '../../../lib/qpathProgress'

// The Explore chapter player: one idea per screen, in the manner of Brilliant.
// Each step is a short title, two or three sentences, and one thing to do.
// Continue unlocks when the step's task is done (a goal reached on a figure,
// or a question answered right); a step with `free: true` is open on arrival.
// When it unlocks, the step's `after` line appears: the insight the task was
// built to produce, said only once the reader has produced it.
//
// A step is { id, title, body, task, render({ done, complete }), after?, free? }.
// `finale` is { title, text } for the screen after the last step.
// `render` is mounted under the step's id, so every step starts fresh.
//
// Layout and movement (2026-12-04). On a wide screen the step is two columns
// that fill the screen under the top bar: the words on the left, the figure
// on the right, the bar pinned below, so a step fits without scrolling. Three
// ways to move: the Back and Continue buttons, the left and right arrow keys
// (ignored while focus is inside the figure, whose sliders use them), and the
// segments of the progress line, each a button for a step already reached.
// A step slides in from the side it was reached from, and going back never
// costs anything: a finished step stays finished.

export default function StepPlayer({ chapter, steps, finale }) {
  const saved = chapterProgress(chapter.id)
  const startAt = saved.done ? 0 : Math.min(saved.step, steps.length - 1)
  const [index, setIndex] = useState(startAt)
  // The furthest step opened, so the progress line can offer every step up
  // to it and none past it.
  const [reached, setReached] = useState(startAt)
  const [dir, setDir] = useState('fwd')
  const [completed, setCompleted] = useState(() => {
    const s = new Set()
    for (let i = 0; i < startAt; i++) s.add(i)
    return s
  })
  const [finished, setFinished] = useState(false)
  const titleRef = useRef(null)
  const first = useRef(true)

  const step = steps[index]
  const done = step.free === true || completed.has(index)
  const last = index === steps.length - 1

  const complete = useCallback(() => {
    setCompleted((prev) => (prev.has(index) ? prev : new Set(prev).add(index)))
  }, [index])

  useEffect(() => {
    if (finished) return
    saveStep(chapter.id, index)
    if (first.current) {
      first.current = false
      return
    }
    window.scrollTo({ top: 0 })
    titleRef.current?.focus({ preventScroll: true })
  }, [index, chapter.id, finished])

  const goTo = useCallback((i) => {
    setDir(i < index ? 'back' : 'fwd')
    setIndex(i)
    setReached((r) => Math.max(r, i))
  }, [index])

  const next = useCallback(() => {
    if (!done) return
    if (!last) goTo(index + 1)
    else {
      markDone(chapter.id)
      setFinished(true)
      window.scrollTo({ top: 0 })
    }
  }, [done, last, goTo, index, chapter.id])

  const back = useCallback(() => {
    if (index > 0) goTo(index - 1)
  }, [index, goTo])

  // Arrow keys move between steps, except from inside the figure: its dials
  // and sliders are driven by the same keys.
  useEffect(() => {
    if (finished) return undefined
    function onKey(e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      const t = e.target
      if (t?.closest?.('.qpc-widget, input, textarea, select, [contenteditable="true"], [role="slider"]')) return
      e.preventDefault()
      if (e.key === 'ArrowRight') next()
      else back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [finished, next, back])

  if (finished) return <ChapterDone chapter={chapter} finale={finale} onReplay={() => {
    setCompleted(new Set())
    setIndex(0)
    setReached(0)
    setDir('fwd')
    setFinished(false)
  }} />

  return (
    <div className="qpc">
      <header className="qpc-top">
        <Link to="/explore" className="qpc-close" aria-label="Leave the chapter and go back to Explore">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5 L15 15 M15 5 L5 15" /></svg>
        </Link>
        <nav className="qpc-progress" aria-label="Steps of this chapter">
          {steps.map((s, i) => {
            const open = i <= reached
            return (
              <button
                key={s.id}
                type="button"
                className={`qpc-seg${i < index || (i === index && done) ? ' is-done' : ''}${i === index ? ' is-here' : ''}`}
                disabled={!open}
                aria-current={i === index ? 'step' : undefined}
                aria-label={`Step ${i + 1} of ${steps.length}: ${s.title}${open ? '' : ' (not reached yet)'}`}
                title={open ? s.title : undefined}
                onClick={() => goTo(i)}
              />
            )
          })}
        </nav>
        <span className="qpc-stepcount">{index + 1} of {steps.length}</span>
      </header>

      <main className="qpc-stage" data-dir={dir}>
        <div className="qpc-head" key={`head-${step.id}`}>
          <p className="qpc-kicker">{chapterLabel(chapter)}: {chapter.title}</p>
          <h1 className="qpc-title" ref={titleRef} tabIndex={-1}>{step.title}</h1>
          <div className="qpc-body">{step.body}</div>
        </div>
        <div className="qpc-widget" key={step.id}>
          {step.render ? step.render({ done, complete }) : null}
        </div>
        <div className="qpc-after-slot" aria-live="polite">
          {done && step.after && <div className="qpc-after" key={`after-${step.id}`}>{step.after}</div>}
        </div>
      </main>

      <footer className="qpc-bar">
        <div className="qpc-bar-inner">
          <button type="button" className="btn-quiet qpc-back" onClick={back} disabled={index === 0}>
            <ArrowLeft size={16} aria-hidden="true" /> Back
          </button>
          <span className={`qpc-task${done ? ' is-done' : ''}`}>
            <span className="qpc-task-dot" aria-hidden="true" />
            {done ? 'Nice. On to the next idea.' : step.task}
          </span>
          <button type="button" className="btn-primary qpc-continue" onClick={next} disabled={!done}>
            {last ? 'Finish' : 'Continue'} <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  )
}

function ChapterDone({ chapter, finale, onReplay }) {
  const nextChapter = nextOf(chapter)
  const canGo = nextChapter?.status === 'open'
  return (
    <div className="qpc qpc-finished">
      <main className="qpc-stage">
        <svg className="qpc-done-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
          <circle cx="32" cy="32" r="28" />
          <path d="M19 33.5 L28 42.5 L45 23" />
        </svg>
        <p className="qpc-kicker">{chapterLabel(chapter)} complete</p>
        <h1 className="qpc-title">{finale?.title ?? 'Chapter complete.'}</h1>
        {finale?.text && <p className="qpc-body-lead">{finale.text}</p>}
        {nextChapter && (
          <div className="qpc-next">
            <span className="qpc-next-label">{canGo ? 'Up next' : 'Coming next'}</span>
            <span className="qpc-next-title">{chapterLabel(nextChapter)}: {nextChapter.title}</span>
            <span className="qpc-next-blurb">{nextChapter.blurb}</span>
          </div>
        )}
        <div className="qpc-finish-actions">
          {canGo ? (
            <>
              <Link to={`/explore/${nextChapter.id}`} className="btn-primary">
                Start the next chapter <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link to="/explore" className="btn-secondary">Back to Explore</Link>
            </>
          ) : (
            <Link to="/explore" className="btn-primary">Back to Explore</Link>
          )}
          <button type="button" className="btn-quiet" onClick={onReplay}>Play it again</button>
        </div>
      </main>
    </div>
  )
}
