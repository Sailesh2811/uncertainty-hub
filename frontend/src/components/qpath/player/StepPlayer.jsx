import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { nextChapter as nextOf, chapterLabel } from '../../../lib/qpathChapters'
import { chapterProgress, markDone, saveStep } from '../../../lib/qpathProgress'

// The Q-Path chapter player: one idea per screen, in the manner of Brilliant.
// Each step is a short title, two or three sentences, and one thing to do.
// Continue unlocks when the step's task is done (a goal reached on a figure,
// or a question answered right); a step with `free: true` is open on arrival.
// When it unlocks, the step's `after` line appears: the insight the task was
// built to produce, said only once the reader has produced it.
//
// A step is { id, title, body, task, render({ done, complete }), after?, free? }.
// `finale` is { title, text } for the screen after the last step.
// `render` is mounted under the step's id, so every step starts fresh.

export default function StepPlayer({ chapter, steps, finale }) {
  const saved = chapterProgress(chapter.id)
  const startAt = saved.done ? 0 : Math.min(saved.step, steps.length - 1)
  const [index, setIndex] = useState(startAt)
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

  function next() {
    if (!done) return
    if (index < steps.length - 1) setIndex(index + 1)
    else {
      markDone(chapter.id)
      setFinished(true)
      window.scrollTo({ top: 0 })
    }
  }

  function back() {
    if (index > 0) setIndex(index - 1)
  }

  if (finished) return <ChapterDone chapter={chapter} finale={finale} onReplay={() => {
    setCompleted(new Set())
    setIndex(0)
    setFinished(false)
  }} />

  return (
    <div className="qpc">
      <header className="qpc-top">
        <Link to="/explore" className="qpc-close" aria-label="Leave the chapter and go back to Explore">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5 L15 15 M15 5 L5 15" /></svg>
        </Link>
        <div
          className="qpc-progress"
          role="progressbar"
          aria-label="Chapter progress"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={index + 1}
        >
          {steps.map((s, i) => (
            <span
              key={s.id}
              className={`qpc-seg${i < index || (i === index && done) ? ' is-done' : ''}${i === index ? ' is-here' : ''}`}
            />
          ))}
        </div>
        <span className="qpc-stepcount">{index + 1} of {steps.length}</span>
      </header>

      <main className="qpc-stage">
        <p className="qpc-kicker">{chapterLabel(chapter)}: {chapter.title}</p>
        <h1 className="qpc-title" ref={titleRef} tabIndex={-1}>{step.title}</h1>
        <div className="qpc-body">{step.body}</div>
        <div className="qpc-widget" key={step.id}>
          {step.render ? step.render({ done, complete }) : null}
        </div>
        <div aria-live="polite">
          {done && step.after && <div className="qpc-after">{step.after}</div>}
        </div>
      </main>

      <footer className="qpc-bar">
        <div className="qpc-bar-inner">
          <button type="button" className="btn-quiet" onClick={back} disabled={index === 0}>
            Back
          </button>
          <span className="qpc-task">{done ? 'Nice. On to the next idea.' : step.task}</span>
          <button type="button" className="btn-primary qpc-continue" onClick={next} disabled={!done}>
            {index === steps.length - 1 ? 'Finish' : 'Continue'}
          </button>
        </div>
      </footer>
    </div>
  )
}

function ChapterDone({ chapter, finale, onReplay }) {
  const nextChapter = nextOf(chapter)
  return (
    <div className="qpc qpc-finished">
      <main className="qpc-stage">
        <p className="qpc-kicker">{chapterLabel(chapter)} complete</p>
        <h1 className="qpc-title">{finale?.title ?? 'Chapter complete.'}</h1>
        {finale?.text && <p className="qpc-body-lead">{finale.text}</p>}
        {nextChapter && (
          <div className="qpc-next">
            <span className="qpc-next-label">{nextChapter.status === 'open' ? 'Up next' : 'Coming next'}</span>
            <span className="qpc-next-title">{chapterLabel(nextChapter)}: {nextChapter.title}</span>
            <span className="qpc-next-blurb">{nextChapter.blurb}</span>
          </div>
        )}
        <div className="qpc-finish-actions">
          <Link to="/explore" className="btn-primary">Back to Explore</Link>
          <button type="button" className="btn-secondary" onClick={onReplay}>Play it again</button>
        </div>
      </main>
    </div>
  )
}
