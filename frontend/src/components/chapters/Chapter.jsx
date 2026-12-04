import { createContext, useContext, useEffect, useId, useRef, useState } from 'react'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion'
import { lessonPlace, readingRow } from './useChapterPage.js'
import OpenInCompiler from '../OpenInCompiler.jsx'

/**
 * Chapter primitives — the furniture every long-form lesson is built from.
 *
 * A lesson used to be one generated document: JSON walked into MDX and poured
 * into a single scrolling column, with the lab and the quiz pinned in a second
 * column beside it. That shape works for a reference entry and badly for
 * teaching, because it cannot say "read this paragraph while looking at that
 * figure", and it puts the interactive lab next to the introduction, where the
 * reader has not yet been told what any of the controls mean.
 *
 * A chapter is the other shape: numbered parts, each a short argument with one
 * figure that carries it, in the order someone actually learns the material —
 * and the lab and the knowledge check at the end, once the vocabulary exists.
 * The furniture matches /learn and the overview page (ruled bars, mono
 * numbering, serif reading voice) so a lesson reads as part of the same
 * publication.
 *
 * These are deliberately dumb layout components. Everything that knows any
 * physics lives in the chapter that uses them.
 */

const ChapterContext = createContext([])

/**
 * Figures number themselves from the chapter's own figure order, which the
 * chapter declares once as a list of ids and `<Figure id>` looks itself up in.
 *
 * Hand-writing "Fig. 4" on each figure means an inserted figure renumbers
 * every one below it in the markup but not in the prose that refers to them,
 * and the sentence saying "as Fig. 4 shows" quietly starts pointing at the
 * wrong picture. A render-order counter would also work and is what this was
 * first written as, but it has to mutate on every render — fragile under
 * concurrent rendering and flagged as such. A declared list costs one line per
 * chapter and cannot get out of step with itself.
 */
function useFigureNumber(id) {
  const order = useContext(ChapterContext)
  const index = order.indexOf(id)
  if (index === -1) {
    // Loud in development, harmless in production: an unregistered figure
    // still renders, it just has no number to show.
    if (import.meta.env?.DEV) {
      console.warn(`[Chapter] figure "${id}" is not in the chapter's figure order`)
    }
    return null
  }
  return index + 1
}

export function ChapterRoot({ figureOrder = [], children }) {
  return (
    <ChapterContext.Provider value={figureOrder}>
      <article className="chapter">{children}</article>
    </ChapterContext.Provider>
  )
}

// Text is never animated in. Parts used to fade up from opacity 0 as they
// scrolled into view, which meant a reader was always reading the half of
// the paragraph that had not finished arriving, and a screen reader could
// announce text that was still invisible. Reading surfaces are static; motion
// belongs to the figures, where it is the content.

/**
 * The chapter cover: what this is, what it assumes, and what you will be able
 * to do at the end. The last of those is the only one a reader can use to
 * decide whether to spend twenty minutes here.
 */
export function ChapterCover({ lessonId, eyebrow, title, lede, meta, children }) {
  // With a lessonId the cover says where the lesson sits and how long it is
  // from the course table, the page list and lessonMeta.js, so the claim and
  // the content cannot drift apart. The chapter's own `meta` rows follow the
  // derived reading row.
  const place = lessonId ? lessonPlace(lessonId) : null
  const reading = lessonId ? readingRow(lessonId) : null
  if (reading && meta) {
    const at = meta.findIndex((row) => row.k === 'Assumes')
    meta = [...meta.slice(0, at + 1), { k: 'Reading', v: reading }, ...meta.slice(at + 1)]
  }
  eyebrow = eyebrow ?? place
  return (
    <header className="chapter-cover" id="chapter-open">
      <div>
        <p className="chapter-cover-eyebrow">{eyebrow}</p>
        <h1 className="chapter-cover-title">{title}</h1>
        <p className="chapter-cover-lede">{lede}</p>
      </div>

      <div className="chapter-cover-side">
        {meta && (
          <dl className="chapter-record">
            {meta.map((row) => (
              <div key={row.k}>
                <dt>{row.k}</dt>
                <dd>{row.v}</dd>
              </div>
            ))}
          </dl>
        )}
        {children}
      </div>
    </header>
  )
}

/**
 * The opening block on pages two and up: the page's own title and lede.
 * The course and the lesson are in the lesson bar above it, so this says only
 * where in the lesson the reader is.
 */
export function ChapterPageOpen({ pages, index }) {
  const current = pages[index]
  return (
    <header className="chapter-page-open" id="chapter-page-open">
      <p className="chapter-page-open-eyebrow">
        {current.practice ? 'Practice' : `Page ${index + 1} of ${pages.filter((p) => !p.practice).length}`}
      </p>
      <h1 className="chapter-page-open-title">{current.title}</h1>
      <p className="chapter-page-open-lede">{current.lede}</p>
    </header>
  )
}

/** One numbered part of the argument. */
export function Part({ id, index, eyebrow, title, lede, children }) {
  const titleId = useId()
  return (
    // Labelled by its own heading, so the section is a named region in a
    // screen reader's landmark list rather than an anonymous one.
    <section className="chapter-part" id={id} aria-labelledby={titleId}>
      <header className="chapter-part-head">
        {/* The part number is shown, and spoken as part of the heading
            ("Part 3"), rather than read as a bare "zero three". */}
        <span className="chapter-part-num" aria-hidden="true">{String(index).padStart(2, '0')}</span>
        <div>
          {eyebrow && <p className="chapter-part-eyebrow">{eyebrow}</p>}
          <h2 className="chapter-part-title" id={titleId}>
            {index != null && <span className="sr-only">Part {index}: </span>}
            {title}
          </h2>
        </div>
      </header>
      {lede && <p className="chapter-lede">{lede}</p>}
      {children}
    </section>
  )
}

/**
 * Body prose, held to a reading measure regardless of how wide the page is.
 *
 * Prose belongs in a Split, beside the figure or the margin cards it talks
 * about. On its own it is a 42rem column in a 92rem page, and 151 of those
 * left more than half of most lesson screens blank. `chapterLayout.test.js`
 * fails on a bare Prose under a Part; `solo` is the deliberate exception, and
 * it centres the column so the emptiness is at least even.
 */
export function Prose({ solo = false, children }) {
  return <div className={`chapter-prose${solo ? ' is-solo' : ''}`}>{children}</div>
}

/**
 * Two columns: prose on one side, the thing it is talking about on the other.
 *
 * This is the layout the chapter format exists for, and leaving it out was the
 * mistake in the first pass — a reading measure is about 34rem, so a single
 * centred column inside a 92rem page spends more than half the screen on
 * nothing while the figure it describes sits a scroll away. Side by side, the
 * paragraph and its figure are visible at once, which is the only arrangement
 * in which "watch α disagree with P(0)" is an instruction the reader can
 * actually follow.
 *
 * The two columns are rarely the same height, and with both started at the
 * top the shorter one used to leave a block of bare page under itself. So the
 * shorter column sticks below the lesson bar while the taller one scrolls
 * past; if it is itself taller than the screen it scrolls to its end first
 * and holds there (see useStickyColumn). Which column that is depends on the
 * width and on what a figure is showing, so it is measured, not declared.
 *
 * `lean` shifts the balance toward the prose for the parts whose right column
 * is a small diagram or a stack of margin cards rather than an instrument.
 */
export function Split({ lean = false, children }) {
  const ref = useRef(null)
  const stick = useStickyColumn(ref)
  return (
    <div
      ref={ref}
      className={`chapter-split${lean ? ' is-lean' : ''}`}
      data-stick={stick?.side}
      style={stick ? { '--stick-top': `${stick.top}px` } : undefined}
    >
      {children}
    </div>
  )
}

// Clear of the sticky lesson bar (the same 5.5rem the parts use as their
// scroll margin) with a little air below it. Kept in step with
// `.chapter-split[data-stick]` in chapters.css.
const STICK_TOP_PX = 96
const STICK_BOTTOM_PX = 16
const TWO_COLUMN_MIN_PX = 900

/**
 * Which column of a two-column Split should stick, and where: `{ side, top }`
 * with side '1' or '2', or null when the layout is one column or the columns
 * are within a few lines of each other.
 *
 * A shorter column that fits under the lesson bar sticks there (top is
 * STICK_TOP_PX). One taller than the screen used to be left alone, because
 * pinned at the top it would hide its own bottom, and so about one Split in
 * five still ended on a block of bare page. It now sticks by its bottom
 * instead: top is negative by exactly the overhang, so the column scrolls
 * normally until its last line is in view, then holds there while the longer
 * column finishes. Heights are taken against the scroller, not the window,
 * because the sticky offset is measured from the scroller's top.
 */
function useStickyColumn(ref) {
  const [stick, setStick] = useState(null)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined' || typeof window === 'undefined') return undefined
    const scroller = el.closest('.app-shell-content-scroll')
    const update = (next) => setStick((prev) => (
      prev?.side === next?.side && prev?.top === next?.top ? prev : next
    ))
    const measure = () => {
      const cols = el.children
      if (cols.length !== 2 || window.innerWidth < TWO_COLUMN_MIN_PX) {
        update(null)
        return
      }
      const a = cols[0].offsetHeight
      const b = cols[1].offsetHeight
      if (Math.abs(a - b) < 80) {
        update(null)
        return
      }
      const view = scroller ? scroller.clientHeight : window.innerHeight
      const shorter = a < b ? a : b
      const fits = shorter <= view - STICK_TOP_PX - STICK_BOTTOM_PX
      update({
        side: a < b ? '1' : '2',
        top: fits ? STICK_TOP_PX : Math.round(view - shorter - STICK_BOTTOM_PX),
      })
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    for (const child of el.children) ro.observe(child)
    window.addEventListener('resize', measure)
    measure()
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [ref])
  return stick
}

/**
 * The margin column of a Split: a figure and the cards that go with it
 * (Takeaway, Trap, RealWorld), stacked. A part whose figure needs the full
 * width puts its cards here instead, so the prose still has something beside
 * it rather than half a page of nothing.
 */
export function Rail({ children }) {
  return <div className="chapter-rail">{children}</div>
}

/**
 * Equal columns, for items of the same kind side by side.
 *
 * The default lets the grid fit as many columns as the width allows, which is
 * right for two or three items. Four is the case that breaks it: only three
 * fit across the page, so the fourth drops onto a row of its own at a third
 * of the width and the block reads as broken rather than as a set. `cols`
 * pins the count instead, so four items sit as a tidy two by two.
 */
export function Row({ cols, children }) {
  return (
    <div className={`chapter-row${cols ? ` is-cols-${cols}` : ''}`}>{children}</div>
  )
}

/**
 * A figure in a ruled frame with a numbered header bar and a caption, in the
 * house style of the overview page. `wide` lets a figure break out past the
 * reading measure, which most of them need.
 *
 * `bleed` drops the frame's horizontal scroll. The frame normally scrolls so a
 * wide diagram cannot push the page sideways — but `overflow` on an ancestor
 * silently disables `position: sticky` inside it, so a figure containing a
 * ScrollStage has to opt out or its sticky visual scrolls away with the page.
 */
export function Figure({ id, label, caption, wide = false, bleed = false, children }) {
  const n = useFigureNumber(id)
  const labelId = useId()
  const captionId = useId()
  // A body wider than its frame scrolls sideways, which a mouse or a finger
  // can do and a keyboard cannot unless the scroller takes focus. Only an
  // overflowing body becomes a tab stop, so thirty figures that fit do not
  // add thirty stops to the page.
  const bodyRef = useRef(null)
  const [scrolls, setScrolls] = useState(false)
  useEffect(() => {
    const el = bodyRef.current
    if (!el || bleed || typeof ResizeObserver === 'undefined') return undefined
    const measure = () => setScrolls(el.scrollWidth > el.clientWidth + 1)
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    measure()
    return () => ro.disconnect()
  }, [bleed])
  const figureName = `${n ? `Fig. ${n} ` : ''}${typeof label === 'string' ? label : 'figure'}`

  return (
    // Named by its header bar ("Fig. 3 The Born rule") and described by its
    // caption. The description used to point at the caption's id even when a
    // figure had no caption, which is a reference to nothing.
    <figure
      className={`chapter-figure${wide ? ' is-wide' : ''}${bleed ? ' is-bleed' : ''}`}
      aria-labelledby={labelId}
      aria-describedby={caption ? captionId : undefined}
    >
      <div className="chapter-figure-bar" id={labelId}>
        <span>{n ? `Fig. ${n}` : 'Figure'}</span>{' '}
        <b>{label}</b>
      </div>
      <div
        ref={bodyRef}
        className="chapter-figure-body"
        {...(scrolls
          ? { tabIndex: 0, role: 'region', 'aria-label': `${figureName}, scrolls sideways` }
          : {})}
      >
        {children}
      </div>
      {caption && (
        <figcaption id={captionId} className="chapter-figure-caption">
          {n && <strong>Fig. {n}</strong>}{n ? '. ' : ''}{caption}
        </figcaption>
      )}
    </figure>
  )
}

/**
 * "Where you have already met this." Every part that can carry one does,
 * because the fastest way to make an abstraction stick is to point at
 * something the reader has already touched with their hands.
 */
export function RealWorld({ title, children }) {
  return (
    <aside className="chapter-real">
      <p className="chapter-real-label">In the real world</p>
      <h3 className="chapter-real-title">{title}</h3>
      <div className="chapter-real-body">{children}</div>
    </aside>
  )
}

/** A misconception worth naming, and what is actually true. */
export function Trap({ claim, truth }) {
  return (
    // Grouped and named so a screen reader hears "Common mistake" before the
    // wrong claim, rather than the claim on its own, which reads as advice.
    // The colons are spoken and not shown: the label column does that job.
    <div className="chapter-trap" role="group" aria-label="Common mistake">
      <p className="chapter-trap-claim">
        <span>Not this<span className="sr-only">: </span></span>
        <span className="chapter-trap-text">{claim}</span>
      </p>
      <p className="chapter-trap-truth">
        <span>This<span className="sr-only">: </span></span>
        <span className="chapter-trap-text">{truth}</span>
      </p>
    </div>
  )
}

/**
 * A number worked all the way through, by hand.
 *
 * The figures in this chapter are instruments: they let a reader watch a
 * quantity move, which builds the right intuition and teaches no arithmetic at
 * all. The knowledge check then asks computational questions — "two amplitudes
 * of +0.5 and −0.5, what is the probability" — that the prose had only ever
 * demonstrated by slider. This closes that gap: one concrete case per part that
 * needs one, with each line saying both what was done and why it was allowed.
 *
 * `steps` is data rather than children so a step cannot be written without its
 * justification, which is the half that does the teaching.
 */
export function Worked({ title, question, steps = [], answer }) {
  return (
    // On a wide page the problem (and, below it, the answer) sits in a left
    // column and the steps run down the right, so a worked example that used
    // to be one long box at full width is two halves a reader can scan
    // across. The source order stays question, steps, answer, which is the
    // order a screen reader hears it in; only the grid moves the answer.
    <aside className="chapter-worked">
      <div className="chapter-worked-grid">
        <div className="chapter-worked-head">
          <p className="chapter-worked-label">Worked example</p>
          <h3 className="chapter-worked-title">{title}</h3>
          {question && <div className="chapter-worked-question">{question}</div>}
        </div>
        <ol className="chapter-worked-steps">
          {steps.map((step, i) => {
            // A step is either {do, why} or the bare instruction. Both spellings
            // are in use across the chapters, and reading `step.do` off a string
            // renders a numbered step with nothing in it, which is a failure a
            // reader sees and a test does not.
            const body = typeof step === 'string' ? step : step.do
            const why = typeof step === 'string' ? null : step.why
            return (
              <li key={typeof why === 'string' ? why : i}>
                <span className="chapter-worked-step-num">{i + 1}</span>
                <div>
                  <div className="chapter-worked-do">{body}</div>
                  {why && <p className="chapter-worked-why">{why}</p>}
                </div>
              </li>
            )
          })}
        </ol>
        {answer && (
          // The answer body is wrapped rather than spread into the grid: an
          // answer made of several nodes (a formula, then a sentence about it)
          // would otherwise become several grid items and wrap down the 5.5rem
          // label column one word at a time.
          <div className="chapter-worked-answer">
            <span>Answer</span>
            <div className="chapter-worked-answer-body">{answer}</div>
          </div>
        )}
      </div>
    </aside>
  )
}

/**
 * One question at the foot of a part, answered on request.
 *
 * Deliberately not scored and not recorded: the knowledge check at the end of
 * the chapter is the assessment, and a second scored thing halfway up the page
 * turns reading into test-taking. This is a retrieval prompt — the reader
 * commits to an answer in their head, then checks it — which is worth far more
 * than re-reading the part and is why the answer is hidden rather than printed
 * beneath the question.
 *
 * The box under the question is where that commitment can be written down.
 * It is optional (the answer can be shown at any time), kept only in this
 * component's state, and stays beside the answer so the two can be compared.
 */
export function SelfCheck({ question, answer }) {
  const [shown, setShown] = useState(false)
  const [attempt, setAttempt] = useState('')
  const answerId = useId()
  const questionId = useId()
  const attemptId = useId()
  // The open/close is a disclosure, not content: under reduced motion it is
  // a cut, which framer-motion does not do on its own for a height tween.
  const reduce = useReducedMotion()

  return (
    <div
      className={`chapter-check${shown ? ' is-open' : ''}`}
      role="group"
      aria-labelledby={questionId}
    >
      {/* Two halves on a wide page: the question and the reader's own attempt
          on the left, the answer panel on the right. The panel is drawn while
          the answer is still hidden, so the right half holds the button
          rather than nothing, and when it opens the answer lands beside the
          attempt it is meant to be compared with. */}
      <div className="chapter-check-grid">
        <div className="chapter-check-ask">
          <p className="chapter-check-label" aria-hidden="true">Check yourself</p>
          <p className="chapter-check-question" id={questionId}>
            <span className="sr-only">Check yourself: </span>
            {question}
          </p>
          <label className="chapter-check-attempt-label" htmlFor={attemptId}>
            Your answer first <span>(optional, not saved)</span>
          </label>
          <textarea
            id={attemptId}
            className="chapter-check-attempt"
            rows={2}
            value={attempt}
            onChange={(e) => setAttempt(e.target.value)}
          />
        </div>
        <div className="chapter-check-reveal">
          {!shown && (
            <p className="chapter-check-hint" aria-hidden="true">
              Commit to an answer, then check it.
            </p>
          )}
          <button
            type="button"
            className="btn-secondary btn-sm chapter-check-toggle"
            aria-expanded={shown}
            aria-controls={answerId}
            onClick={() => setShown((v) => !v)}
          >
            {shown ? 'Hide the answer' : 'Show the answer'}
          </button>
          {/* The region always exists, so aria-controls points at something even
              while the answer is closed; only its contents come and go. */}
          <div id={answerId}>
            <AnimatePresence initial={false}>
              {shown && (
                <Motion.div
                  className="chapter-check-answer"
                  initial={reduce ? false : { height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="chapter-check-answer-body">{answer}</div>
                </Motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  )
}

/** The single sentence to keep if you keep nothing else from a part. */
export function Takeaway({ children }) {
  return (
    // The body is wrapped so that a takeaway made of several inline nodes
    // (text, a formula, more text) stays one grid cell instead of being dealt
    // into the label column a fragment at a time.
    <p className="chapter-takeaway">
      <span className="chapter-takeaway-label">Keep this<span className="sr-only">: </span></span>
      <span className="chapter-takeaway-body">{children}</span>
    </p>
  )
}

/**
 * A short program shown as text, for the QTM 05 Programming chapters.
 *
 * `code` is the program, `output` (optional) what it prints, and `title` a
 * one-line label such as the file name or what the program does. It sits in a
 * Split beside the Prose that explains it, like a figure, but it is not a
 * numbered figure: code is read line by line, not looked at. Text inside
 * <pre>/<code> is exempt from the raw-maths check in chapterLayout.test.jsx,
 * so `x**2` and `qt.sigmaz()` may be written as they are typed; the title is
 * set in <code> too, so a file name such as `bell_pair.py` is not read as maths.
 */
export function CodeListing({ title, code, output, language = 'python' }) {
  const labelId = useId()
  return (
    <div className="chapter-code" role="group" aria-labelledby={title ? labelId : undefined}>
      <div className="chapter-code-head">
        {title && <p className="chapter-code-title" id={labelId}><code>{title}</code></p>}
        {language === 'python' && (
          <OpenInCompiler code={code} label="Open in Compiler" className="redirect-chip redirect-chip--sm" />
        )}
      </div>
      <pre className="chapter-code-body"><code data-language={language}>{String(code).replace(/\n$/, '')}</code></pre>
      {output != null && (
        <>
          <p className="chapter-code-output-label">Prints</p>
          <pre className="chapter-code-output"><code>{String(output).replace(/\n$/, '')}</code></pre>
        </>
      )}
    </div>
  )
}

/**
 * The last thing on the page before the lab: what this chapter settled, and —
 * just as important — what it deliberately did not.
 *
 * A reader who finishes a first chapter on qubits without being told that
 * *nothing here was about more than one qubit* will assume the subject is
 * mostly covered, and will read the entanglement lesson as an odd addendum
 * rather than the point. Naming the deferrals is what makes the next chapter
 * feel like a continuation instead of a fresh start.
 */
export function ChapterExit({ label, lede, settled = [], deferred = [], children }) {
  const headingId = useId()
  // `deferred` is written two ways across the chapters: {k, v} rows with a
  // name and a reason, or a bare sentence (the hardware chapters). Reading
  // `row.k` off a string gave every row the key `undefined`, which is the
  // duplicate-key warning, and drew an empty <dt> above nothing. Named rows
  // stay a description list; bare sentences become a plain list.
  const named = deferred.filter((row) => row && typeof row === 'object' && 'k' in row)
  const plain = deferred.filter((row) => !(row && typeof row === 'object' && 'k' in row))

  return (
    <section className="chapter-exit" id="chapter-exit" aria-labelledby={headingId}>
      <div className="chapter-exit-head">
        <h2 className="chapter-exit-label" id={headingId}>{label}</h2>
        {lede && <p className="chapter-exit-lede">{lede}</p>}
      </div>
      <div className="chapter-exit-cols">
        <div className="chapter-exit-col">
          <h3>What you can now do</h3>
          <ul className="chapter-exit-settled">
            {settled.map((item, i) => (
              // Index keys: the list is static copy, never reordered, and an
              // item may be a node rather than a string.
              <li key={typeof item === 'string' ? item : i}>{item}</li>
            ))}
          </ul>
        </div>
        {deferred.length > 0 && (
          <div className="chapter-exit-col">
            <h3>Left for later, on purpose</h3>
            {named.length > 0 && (
              <dl className="chapter-exit-deferred">
                {named.map((row, i) => (
                  <div key={typeof row.k === 'string' ? row.k : i}>
                    <dt>{row.k}</dt>
                    <dd>{row.v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {plain.length > 0 && (
              <ul className="chapter-exit-deferred chapter-exit-deferred-plain">
                {plain.map((item, i) => (
                  <li key={typeof item === 'string' ? item : i}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      {children}
    </section>
  )
}

/**
 * A figure that stays put while its commentary scrolls past — the pattern the
 * overview page uses for the cryostat. The caller supplies the sticky visual
 * and a list of steps; the active step is reported back so the visual can
 * follow along.
 *
 * The active step is chosen by measuring which step's top has most recently
 * crossed a reading line, rather than by IntersectionObserver, so the boundary
 * is identical scrolling up and scrolling down.
 */
export function ScrollStage({ figure, steps, activeIndex, onStepRefs }) {
  return (
    <div className="chapter-stage">
      <div className="chapter-stage-sticky">{figure}</div>
      <ol className="chapter-stage-steps">
        {steps.map((step, i) => (
          <li
            key={step.id}
            ref={onStepRefs(i)}
            className={`chapter-stage-step${i === activeIndex ? ' is-active' : ''}`}
            aria-current={i === activeIndex ? 'step' : undefined}
          >
            <span className="chapter-stage-step-num">{String(i + 1).padStart(2, '0')}</span>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
