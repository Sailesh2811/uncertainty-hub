import { useEffect, useRef, useState, useCallback, lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion, useReducedMotion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import MathText from '../components/MathText.jsx'
import SectionRail from '../components/SectionRail.jsx'
import LazyMount from '../components/LazyMount.jsx'
import HomeActions from '../components/HomeActions.jsx'
import { useSessionUser } from '../lib/useSessionUser.js'
import { STAGES } from '../lib/cryostatStages'
import './lesson.css'
import './About.css'

// Three.js is by far the heaviest dependency in the app, and both figures that
// use it sit below the fold on what is also the landing page. Splitting them
// out keeps the abstract and the record card painting on the first chunk; the
// apparatus streams in behind. Same treatment as the hero figure on /learn.
const Cryostat3D = lazy(() => import('../components/Cryostat3D'))
const QubitPlayground = lazy(() => import('../components/QubitPlayground'))
const BlochSandboxLink = lazy(() => import('../components/BlochSandboxLink'))
import OpenInCompiler from '../components/OpenInCompiler.jsx'

// The program the Fig. 4 card shows, so "Run this in the Compiler" opens
// exactly what the reader just read.
const BELL_CODE = `from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

# Two qubits, fully entangled
qc = QuantumCircuit(2, 2)
qc.h(0)          # superposition
qc.cx(0, 1)      # entangle
qc.measure([0, 1], [0, 1])

counts = AerSimulator().run(qc).result().get_counts()
print(counts)
`
import { PRODUCT_NAME } from '../lib/branding.js'
import ProductWordmark from '../components/ui/ProductWordmark.jsx'
import BrandWordmark from '../components/ui/BrandWordmark.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import { TRACKS } from '../lib/lessons.js'
import { COURSES } from '../lib/courses.js'
import { PROJECT_SEO } from '../lib/seo.js'

/**
 * About — the landing page, told as a story in five sections.
 *
 * The order: the hero with the one decision (start, or resume where you
 * stopped), the motive (why any of this matters), the machine (the 3D
 * cryostat), the tools, a live qubit, real code, and the decision again
 * at the close. The surfaces speak the vernacular of a physics lab: ruled
 * boxes and captions under visuals.
 *
 * This is also the page search engines land on, so the headings carry the
 * phrases people actually type ("learn quantum computing", "quantum
 * mechanics", "quantum hardware", "quantum projects") in sentences that still
 * read as the story. There is exactly one <h1>; every chapter title is an h2.
 * The static metadata for crawlers that do not run JS lives in index.html.
 */

// The sections below the hero used to fade in on scroll. They no longer do:
// reading surfaces are static, framer-motion ignores the reduced-motion
// safety net in index.css, and a section held at opacity 0 until it scrolls
// into view is blank in print, in a screenshot and for a reader who jumps to
// it from the rail.

// The left-gutter rail: one rule per section, in reading order.
// The closing "Begin" band at the foot of the page is intentionally not in
// the rail — it is a short end cap, too shallow to count as a section, and
// its indicator used to sit permanently active with nothing to scroll into.
const RAIL = [
  { id: 'lab-cover', label: 'Start' },
  { id: 'lab-cryostat', label: 'The machine' },
  { id: 'lab-tools', label: 'The tools' },
  { id: 'lab-demo', label: 'A qubit' },
  { id: 'lab-execution', label: 'Real code' },
]

const TOTAL_LESSONS = TRACKS.reduce((n, t) => n + t.lessons.length, 0)
// Counted from the roster rather than typed, so the claim cannot drift.
const TOTAL_PROJECTS = Object.keys(PROJECT_SEO).length

const APPARATUS = [
  {
    panel: 'a',
    title: 'A simulator in every lesson',
    body: 'Each lesson has its own lab, built for that one idea. You change a value, and the quantum state changes in front of you.',
    figure: 'Bloch',
  },
  {
    panel: 'b',
    title: 'Quantum circuit sandbox',
    body: 'Drag gates onto qubits and watch what happens. The state vector and every Bloch sphere update the moment a gate lands.',
    figure: 'Circuit',
  },
  {
    panel: 'c',
    title: 'Python and Qiskit compiler',
    body: 'Write real Qiskit, PennyLane or Cirq code and run it. You get back printed output, error tracebacks and Matplotlib plots.',
    figure: 'Terminal',
  },
  {
    panel: 'd',
    title: 'Quantum projects',
    body: `${TOTAL_PROJECTS} guided builds, from a random-number generator to surface-code error correction.`,
    figure: 'Flask',
  },
  {
    panel: 'e',
    title: 'Research notebook',
    body: 'One page for notes, equations, runnable code and circuit diagrams, side by side.',
    figure: 'Notebook',
  },
  {
    panel: 'f',
    title: 'Beginner to research',
    body: `${TRACKS.length} levels, in order. Read, explore the lab, pass the check, review later.`,
    figure: 'Layers',
  },
]

/* ── Figure glyphs: line-drawn, single-weight, paper-figure register ── */
function FigureGlyph({ name }) {
  const c = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' }
  const paths = {
    Bloch: (
      <>
        <circle cx="16" cy="16" r="10" {...c} />
        <ellipse cx="16" cy="16" rx="10" ry="3.6" {...c} opacity="0.5" />
        <path d="M16 16 L22 9" {...c} />
        <circle cx="22" cy="9" r="1.6" fill="currentColor" stroke="none" />
      </>
    ),
    Circuit: (
      <>
        <path d="M4 11h24M4 21h24" {...c} opacity="0.45" />
        <rect x="9" y="7" width="8" height="8" rx="1" {...c} />
        <circle cx="22" cy="11" r="2" fill="currentColor" stroke="none" />
        <path d="M22 11v10" {...c} />
        <circle cx="22" cy="21" r="3.2" {...c} />
      </>
    ),
    Terminal: (
      <>
        <rect x="4" y="6" width="24" height="20" rx="2" {...c} />
        <path d="M9 13l4 3-4 3M16 19h7" {...c} />
      </>
    ),
    Flask: (
      <>
        <path d="M13 4v9L6 25a2 2 0 002 3h16a2 2 0 002-3l-7-12V4" {...c} />
        <path d="M11 4h10" {...c} />
        <path d="M9.5 19h13" {...c} opacity="0.5" />
      </>
    ),
    Notebook: (
      <>
        <rect x="7" y="4" width="19" height="24" rx="2" {...c} />
        <path d="M12 4v24" {...c} opacity="0.5" />
        <path d="M16 11h6M16 16h6M16 21h3" {...c} />
      </>
    ),
    Layers: (
      <>
        <path d="M16 5l11 5.5L16 16 5 10.5z" {...c} />
        <path d="M5 16l11 5.5L27 16" {...c} opacity="0.6" />
        <path d="M5 21.5L16 27l11-5.5" {...c} opacity="0.35" />
      </>
    ),
  }
  return <svg viewBox="0 0 32 32" aria-hidden="true">{paths[name] ?? paths.Bloch}</svg>
}

/* ── Section heading: title carries its own weight, no kicker ── */
function SectionHead({ title, lede }) {
  return (
    <header className="section-head">
      <h2 className="section-title">{title}</h2>
      {lede && <p className="section-lede">{lede}</p>}
    </header>
  )
}

export default function About() {
  const user = useSessionUser()
  // framer-motion does not read the CSS reduced-motion net, so the one
  // entrance left on this page asks for itself.
  const still = useReducedMotion()
  const enter = (delay = 0) => (still ? {} : {
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1], delay },
  })
  const [active, setActive] = useState(0)
  const stageRefs = useRef([])

  // Walk the cryostat as the reader scrolls the stage descriptions. The 3D
  // scene is a pure function of `active`, so this is the only wiring needed.
  useEffect(() => {
    const els = stageRefs.current.filter(Boolean)
    if (!els.length) return undefined

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible) {
          const i = els.indexOf(visible.target)
          if (i >= 0) setActive(i)
        }
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: [0, 0.5, 1] },
    )

    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  const setStageRef = useCallback((i) => (el) => { stageRefs.current[i] = el }, [])

  return (
    <div className="about-lab">
      <SectionRail items={RAIL} />

      {/* ══ Cover: two-column hero ══ */}
      <section className="lab-cover" id="lab-cover">
        <Motion.div className="lab-cover-left" {...enter()}>
          {/* The product is named first, in its own mark, with the company as
              the credit under it: the same two marks as the header, at the
              size of a title page. The h1 below stays the sentence people
              search for. */}
          <p className="lab-cover-brand">
            <ProductWordmark className="lab-cover-product" />
            <span className="lab-cover-credit">
              by <BrandWordmark className="lab-cover-company" />
            </span>
          </p>
          <h1 className="lab-cover-title">
            Learn quantum computing at the <em>deepest layer</em> of the universe.
          </h1>
          <p className="lab-cover-lede">
            {TOTAL_LESSONS} lessons, {TOTAL_PROJECTS} projects, and a compiler that runs real Qiskit.
            From a single qubit to quantum hardware, error correction and open research.
            Free to start with an account.
          </p>
          <HomeActions user={user} />
        </Motion.div>

        <Motion.div className="lab-cover-right" id="lab-abstract" {...enter(0.12)}>
          <h2 className="lab-motive-title">
            Nature does not run on <em>certainty</em>. It runs on chances.
          </h2>
          <p className="lab-motive-body">
            An electron is not simply here or there. It holds several possibilities at once,
            and those possibilities can add up or cancel out, like waves on water. For a hundred
            years this was a strange fact about nature. Today it is a new way to compute.
            {' '}{PRODUCT_NAME} tells that story one idea at a time: the plain explanation, the
            math in full, and a simulation you can change with your own hands.
          </p>

          {/* A description list, so each number is read with its name. */}
          <dl className="lab-stats">
            <div className="lab-stat">
              <dt className="lab-stat-label">Lessons</dt>
              <dd className="lab-stat-n">{TOTAL_LESSONS}</dd>
            </div>
            <div className="lab-stat">
              <dt className="lab-stat-label">Projects</dt>
              <dd className="lab-stat-n">{TOTAL_PROJECTS}</dd>
            </div>
            <div className="lab-stat">
              <dt className="lab-stat-label">Levels</dt>
              <dd className="lab-stat-n">{TRACKS.length}</dd>
            </div>
            <div className="lab-stat">
              <dt className="lab-stat-label">Courses</dt>
              <dd className="lab-stat-n">{COURSES.length}</dd>
            </div>
          </dl>
        </Motion.div>
      </section>

      {/* ══ Fig. 1: cryostat ══ */}
      <section className="cryo-section" id="lab-cryostat">
        <SectionHead
          title="Inside a quantum computer: a journey to 10 millikelvin"
          lede="A qubit is a real circuit that only behaves quantumly when almost all heat is gone. Scroll to ride down through the fridge, one stage colder at a time."
        />
        <div className="cryo-layout">
          <div className="cryo-sticky">
            <figure className="cryo-frame">
              <div className="cryo-viewport">
                <LazyMount fallback={<div className="cryo-stage-placeholder" />}>
                  <Suspense fallback={<div className="cryo-stage-placeholder" />}>
                    <Cryostat3D active={active} />
                  </Suspense>
                </LazyMount>
                <div className="cryo-hud" aria-hidden="true">
                  <span className="cryo-hud-temp">{STAGES[active].temp}</span>
                  <span className="cryo-hud-name">{STAGES[active].name}</span>
                </div>
                <div className="cryo-scale" aria-hidden="true">
                  {STAGES.map((s, i) => (
                    <span key={s.id} className={`cryo-tick${i === active ? ' is-active' : ''}`}>
                      <i />
                      {s.temp}
                    </span>
                  ))}
                </div>
              </div>
              <figcaption className="fig-caption cryo-caption">
                <b>Fig. 1</b> A dilution refrigerator. Six stages, each colder than the one above.
                At the bottom sits the quantum processor, at 10 mK.
              </figcaption>
            </figure>
          </div>

          <ol className="cryo-log">
            {STAGES.map((s, i) => (
              <li
                key={s.id}
                ref={setStageRef(i)}
                className={`cryo-entry${i === active ? ' is-active' : ''}`}
              >
                <div className="cryo-entry-head">
                  <span className="cryo-entry-temp">{s.temp}</span>
                  <span className="cryo-entry-name">{s.name}</span>
                </div>
                <p className="cryo-entry-body">{s.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ══ Fig. 2: apparatus ══ */}
      <section className="lab-section" id="lab-tools">
        <SectionHead
          title="Every idea comes with a tool to test it"
          lede="The simulators do the actual quantum math. The compiler runs actual Python."
        />
        <div className="box">
          <div className="box-bar">
            <span>Fig. 2 · Your workbench</span>
            <b>{APPARATUS.length} panels</b>
          </div>
          <div className="apparatus-grid">
            {APPARATUS.map((a) => (
              <article key={a.panel} className="apparatus">
                <div className="apparatus-head">
                  <span className="apparatus-figure"><FigureGlyph name={a.figure} /></span>
                  <h3 className="apparatus-title">{a.title}</h3>
                </div>
                <p className="apparatus-body">{a.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ══ Fig. 3: the Bloch sphere ══ */}
      <section className="lab-section" id="lab-demo">
        <div className="demo-split">
          <div className="demo-copy">
            <SectionHead
              title="A qubit is not a bit that hasn't decided yet"
              lede="Drag the arrow on the sphere, or focus it and use the arrow keys, and watch the measurement odds change."
            />
            <p className="lab-prose">
              A classical bit is 0 or 1. A qubit can point anywhere on a sphere, called the Bloch
              sphere. Every point on it is a possible state, written as:
            </p>
            <MathText
              block
              value="\ket{\psi} = \cos\!\left(\tfrac{\theta}{2}\right)\ket{0} + e^{i\varphi}\sin\!\left(\tfrac{\theta}{2}\right)\ket{1}"
              className="lab-eq-display"
            />
            <p className="lab-prose">
              The angle <MathText value="\theta" /> sets how likely you are to measure
              0 or 1. The angle <MathText value="\varphi" /> is the phase. Phase
              never shows up in a single measurement. Yet it is exactly what quantum
              algorithms use to make wrong answers cancel and right answers grow.
            </p>
          </div>

          <div className="demo-stage">
            <div className="box demo-figure">
              <div className="box-bar box-bar--action">
                <span>Fig. 3 · Bloch sphere</span>
                <Suspense
                  fallback={(
                    <Link to="/sandbox" className="redirect-chip redirect-chip--sm">
                      Continue this state in the Sandbox <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  )}
                >
                  <BlochSandboxLink className="redirect-chip redirect-chip--sm" />
                </Suspense>
              </div>
              <div className="demo-figure-body">
                <LazyMount fallback={<div className="bloch-placeholder" />}>
                  <Suspense fallback={<div className="bloch-placeholder" />}>
                    <QubitPlayground />
                  </Suspense>
                </LazyMount>
              </div>
              <p className="fig-caption">
                <b>Fig. 3</b> One qubit on the Bloch sphere. Tilting the arrow changes
                the odds. Turning it around the equator changes only the phase.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ══ Fig. 4: the compiler ══ */}
      <section className="lab-section" id="lab-execution">
        <div className="demo-split demo-split--flip">
          <div className="demo-copy">
            <SectionHead
              title="Write quantum code in Qiskit. Watch it actually run."
              lede="Your program runs in a sandbox with the real quantum libraries installed."
            />
            <p className="lab-prose">
              When you are ready to stop dragging gates and start writing programs, open the
              compiler. Your code runs on our server with Qiskit, Qiskit Aer, PennyLane and Cirq.
            </p>
            <div className="box spec-list">
              <div className="spec">
                <span className="spec-key">On the server</span>
                <span className="spec-val">Qiskit · Aer · Cirq · PennyLane</span>
              </div>
              <div className="spec">
                <span className="spec-key">In the browser</span>
                <span className="spec-val">State vector sandbox</span>
              </div>
              <div className="spec">
                <span className="spec-key">Access</span>
                <span className="spec-val">Account required</span>
              </div>
            </div>
          </div>

          <div className="demo-stage">
            <div className="box term">
              <div className="box-bar box-bar--action">
                {/* One file name, not a row of tabs: a second "tab" here
                    looked like a control and did nothing. */}
                <span className="term-tab is-active">bell_state.py</span>
                <OpenInCompiler
                  code={BELL_CODE}
                  label="Run this in the Compiler"
                  className="redirect-chip redirect-chip--sm"
                />
              </div>
              <pre className="term-body" aria-hidden="true">
                <code>
                  <span className="tk-kw">from</span> qiskit <span className="tk-kw">import</span> QuantumCircuit{'\n'}
                  <span className="tk-kw">from</span> qiskit_aer <span className="tk-kw">import</span> AerSimulator{'\n'}
                  {'\n'}
                  <span className="tk-cm"># Two qubits, fully entangled</span>{'\n'}
                  qc = <span className="tk-cl">QuantumCircuit</span>(<span className="tk-nu">2</span>, <span className="tk-nu">2</span>){'\n'}
                  qc.<span className="tk-fn">h</span>(<span className="tk-nu">0</span>){'          '}<span className="tk-cm"># superposition</span>{'\n'}
                  qc.<span className="tk-fn">cx</span>(<span className="tk-nu">0</span>, <span className="tk-nu">1</span>){'       '}<span className="tk-cm"># entangle</span>{'\n'}
                  qc.<span className="tk-fn">measure</span>([<span className="tk-nu">0</span>, <span className="tk-nu">1</span>], [<span className="tk-nu">0</span>, <span className="tk-nu">1</span>]){'\n'}
                  {'\n'}
                  counts = <span className="tk-cl">AerSimulator</span>().<span className="tk-fn">run</span>(qc).<span className="tk-fn">result</span>().<span className="tk-fn">get_counts</span>(){'\n'}
                  <span className="tk-fn">print</span>(counts)
                </code>
              </pre>
              <div className="term-out">
                <span className="term-out-tag">stdout</span>
                <code>{"{'00': 497, '11': 527}"}</code>
              </div>
              <p className="fig-caption">
                <b>Fig. 4</b> Two entangled qubits (a Bell state), measured 1024 times.
                Only 00 or 11 appear, because the two qubits always agree.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ══ Closing ══ */}
      <section className="lab-close" id="lab-start" aria-labelledby="lab-close-title">
        <div className="lab-close-inner">
          <h2 className="lab-close-title" id="lab-close-title">Start with a single qubit</h2>
          <p className="lab-close-body">
            {TOTAL_LESSONS} lessons, each with its own lab. Begin with the first,
            or pick up where you stopped.
          </p>
          {/* The page ends on the same decision it opens with (start or
              resume, from useResume), so a reader who scrolled the whole
              story is not left with only a link off the site. Mounted near
              view, so the second progress read waits until it is needed. */}
          <LazyMount fallback={<div className="lab-close-actions-placeholder" />}>
            <HomeActions user={user} align="center" />
          </LazyMount>
        </div>
      </section>

      <SiteFooter />
    </div>
  )
}
