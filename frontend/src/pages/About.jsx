import { useEffect, useRef, useState, useCallback, Fragment, lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion } from 'framer-motion'
import { ArrowRight, ArrowDown } from 'lucide-react'
import MathText from '../components/MathText.jsx'
import SectionRail from '../components/SectionRail.jsx'
import CoverScene from '../components/CoverScene.jsx'
import LazyMount from '../components/LazyMount.jsx'
import { STAGES } from '../lib/cryostatStages'
import './lesson.css'
import './About.css'

// Three.js is by far the heaviest dependency in the app, and both figures that
// use it sit below the fold on what is also the landing page. Splitting them
// out keeps the abstract and the record card painting on the first chunk; the
// apparatus streams in behind. Same treatment as the hero figure on /learn.
const Cryostat3D = lazy(() => import('../components/Cryostat3D'))
const QubitPlayground = lazy(() => import('../components/QubitPlayground'))
import { BRAND_NAME, TAGLINE } from '../lib/branding.js'
import { TRACKS } from '../lib/lessons.js'

/**
 * About — the landing page, told as a story in chapters.
 *
 * The skeleton is conventional on purpose (hero → evidence → apparatus →
 * live demonstration → curriculum → call to action), and the surfaces still
 * speak the vernacular of a physics lab: ruled boxes, quantities with units,
 * captions under the visuals. The *copy* is a narrative: the reader goes down
 * to the rule layer of nature (Ch. 1), into the machine built on it (Ch. 2),
 * picks up the tools (Ch. 3), meets a qubit (Ch. 4), writes code (Ch. 5) and
 * is handed the path (Ch. 6).
 *
 * This is also the page search engines land on, so the headings carry the
 * phrases people actually type ("learn quantum computing", "quantum
 * mechanics", "quantum hardware", "quantum projects") in sentences that still
 * read as the story. There is exactly one <h1>; every chapter title is an h2.
 * The static metadata for crawlers that do not run JS lives in index.html.
 */

const reveal = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-70px' },
  transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
}

// ── The record card: a paper's metadata block, above the abstract ──
const RECORD = [
  { k: 'You start', v: 'With one qubit' },
  { k: 'You finish', v: 'At fault tolerance and quantum machine learning' },
  { k: 'You learn by', v: 'Reading, doing the math, running simulations' },
  { k: 'You build with', v: 'Qiskit · Stim · PennyLane · Cirq' },
  { k: 'You bring', v: 'Complex numbers and basic matrix algebra' },
]

// The left-gutter rail: one rule per chapter, in reading order. Ids live on the
// <section> elements below; the labels are the chapter labels, shortened.
const RAIL = [
  { id: 'lab-cover', label: 'Prologue' },
  { id: 'lab-abstract', label: 'The rules' },
  { id: 'lab-cryostat', label: 'The machine' },
  { id: 'lab-tools', label: 'The tools' },
  { id: 'lab-demo', label: 'A qubit' },
  { id: 'lab-execution', label: 'Real code' },
  { id: 'lab-curriculum', label: 'The path' },
  { id: 'lab-start', label: 'Begin' },
]

const TOTAL_LESSONS = TRACKS.reduce((n, t) => n + t.lessons.length, 0)

// ── Measured quantities, not marketing counters. Units carry the meaning. ──
const READOUT = [
  { value: String(TOTAL_LESSONS), unit: 'lessons', note: 'each one: the idea, the math, a simulation' },
  { value: '24', unit: 'projects', note: 'real builds, from random numbers to error correction' },
  { value: '5', unit: 'engines', note: 'Stim · Qiskit · Aer · PennyLane · Cirq' },
  { value: '12', unit: 'qubits', note: 'simulated in your browser, nothing to install' },
]

const APPARATUS = [
  {
    panel: 'a',
    title: 'A simulator in every lesson',
    body: 'Each lesson has its own lab, built for that one idea. You change a value, and the quantum state changes in front of you. Small circuits run in your browser. Heavy ones run on our Stim and Qiskit backend.',
    figure: 'Bloch',
  },
  {
    panel: 'b',
    title: 'Quantum circuit sandbox',
    body: 'Drag gates onto qubits and watch what happens. The state vector, the measurement odds and every Bloch sphere update the moment a gate lands. When you like the circuit, export it as Qiskit code.',
    figure: 'Circuit',
  },
  {
    panel: 'c',
    title: 'Python and Qiskit compiler',
    body: 'Write real Qiskit, PennyLane or Cirq code and run it. You get back what your own machine would give you: printed output, error tracebacks and Matplotlib plots.',
    figure: 'Terminal',
  },
  {
    panel: 'd',
    title: 'Quantum projects',
    body: 'Twenty-four guided builds. The first is a quantum random-number generator. The last reaches surface-code error correction. Each one pairs a live lab with step-by-step code.',
    figure: 'Flask',
  },
  {
    panel: 'e',
    title: 'Research notebook',
    body: 'One page for notes, equations, runnable code and circuit diagrams. Your reasoning stays next to the experiment it explains.',
    figure: 'Notebook',
  },
  {
    panel: 'f',
    title: 'Four learning tracks',
    body: 'Beginner to research, in order. Every lesson follows the same rhythm: the idea in words, then the math, then a simulation you can change, then a check that it stuck.',
    figure: 'Layers',
  },
]

/* Tracks are named for what they cover, not for how hard they are: a reader
   deciding where to start is choosing a subject, and "Intermediate" tells them
   nothing about one. The name and the lesson count both come from
   lib/lessons.js, so this table cannot drift from the syllabus — only the
   editorial columns are written here. `css` keys the track colour ramp and is
   kept separate from the roster's own key, which spells it "advance". */
const CURRICULUM = [
  {
    track: 'beginner',
    css: 'beginner',
    scope: 'Qubits and state vectors, single-qubit gates, superposition, entanglement, measurement.',
    prereq: 'Complex numbers and basic matrix algebra.',
  },
  {
    track: 'intermediate',
    css: 'intermediate',
    scope: 'Multi-qubit registers, the quantum Fourier transform, Grover search, phase estimation, teleportation, noise and error correction.',
    prereq: 'The first track, or already comfortable with Dirac notation.',
  },
  {
    track: 'advance',
    css: 'advanced',
    scope: 'QAOA, Shor factoring, quantum walks, Hamiltonian simulation, surface codes.',
    prereq: 'Comfort with unitary matrices and the basics of complexity.',
  },
  {
    track: 'research',
    css: 'research',
    scope: 'Quantum machine learning, variational algorithms, quantum chemistry, fault tolerance, topological qubits, networking.',
    prereq: 'Everything above, and the math behind it.',
  },
].map((row) => {
  const track = TRACKS.find((t) => t.key === row.track)
  return {
    ...row,
    label: track.topic,
    count: `${track.lessons.length} ${row.track === 'research' ? 'studios' : 'lessons'}`,
  }
})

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

/* ── Section header set as a figure caption line ── */
function FigureHead({ n, label, title, lede }) {
  return (
    <header className="fig-head">
      <div className="fig-marker">
        <span className="fig-n">Chapter&nbsp;{n}</span>
        <span className="fig-rule" aria-hidden="true" />
        <span className="fig-label">{label}</span>
      </div>
      <h2 className="fig-title">{title}</h2>
      {lede && <p className="fig-lede">{lede}</p>}
    </header>
  )
}

export default function About() {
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

      {/* ══ Cover: the title page. A drawn quantum sky, and over it the
             name of the thing and enough prose to tell a first-time reader
             what they will be doing here. ══ */}
      <section className="lab-cover" id="lab-cover">
        <CoverScene />

        <Motion.div
          className="lab-cover-copy"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="lab-cover-eyebrow">
            <span className="lab-eyebrow-dot" aria-hidden="true" />
            {TAGLINE}
          </p>
          <h1 className="lab-cover-title">
            Learn quantum computing at the <em>deepest layer</em> of the universe.
          </h1>
          <p className="lab-cover-lede">
            Zoom in on anything. Past the cells, past the atoms. Down there the world stops being
            certain. A particle has no fixed place, only chances of being found in each one.
            Quantum mechanics is the rulebook for those chances. A quantum computer is a machine
            built to use them.
          </p>
          <p className="lab-cover-lede lab-cover-lede--sub">
            This is where you learn that rulebook and build with it. You begin with a single qubit.
            You end at quantum hardware, error correction and open research. Along the way:{' '}
            {TOTAL_LESSONS} lessons, 24 quantum projects, and a compiler that runs real Qiskit.
            Free to start. No account needed.
          </p>
          <div className="lab-actions">
            <Link to="/lesson/qubits_states" className="lab-btn">
              Meet your first qubit <ArrowRight size={16} />
            </Link>
            <Link to="/learn" className="lab-link">
              See the whole journey <ArrowRight size={14} />
            </Link>
          </div>

          <button
            type="button"
            className="lab-cover-cue"
            onClick={() => {
              document.getElementById('lab-abstract')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }}
          >
            <span>Scroll to begin the story</span>
            <ArrowDown size={14} />
          </button>
        </Motion.div>
      </section>

      {/* ══ Hero: title, abstract, and the record card ══ */}
      <section className="lab-hero" id="lab-abstract">
        <Motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="lab-eyebrow">
            <span className="lab-eyebrow-dot" aria-hidden="true" />
            Chapter 1 · The rules nobody expected
          </div>
          {/* h2, not h1: the cover already carries the page's one h1. */}
          <h2 className="lab-title">
            Nature does not run on <em>certainty</em>. It runs on chances.
          </h2>
          <p className="lab-abstract">
            A century ago, physicists found that the smallest things in the universe break our
            everyday rules. An electron is not simply here or there. It holds several possibilities
            at once, and those possibilities can add up or cancel out, like waves on water. For a
            hundred years this was a strange fact about nature. Today it is a new way to compute.
          </p>
          <p className="lab-abstract">
            {BRAND_NAME} tells that story one idea at a time. For each idea you get the plain
            explanation, the math written out in full, and a simulation you can change with your
            own hands. You do not just read about quantum mechanics. You watch it work.
          </p>
          <div className="lab-actions">
            <Link to="/lesson/qubits_states" className="lab-btn">
              Start learning quantum <ArrowRight size={16} />
            </Link>
            <Link to="/projects" className="lab-link">
              Build quantum projects <ArrowRight size={14} />
            </Link>
          </div>
          <p className="cryo-cue">
            <ArrowDown size={13} /> Keep scrolling. Next stop: the coldest place in the building
          </p>
        </Motion.div>

        <Motion.div
          className="lab-hero-side"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="box record">
            <div className="box-bar">
              <span>Record</span>
              <b>Open access</b>
            </div>
            <dl>
              {RECORD.map((r) => (
                <Fragment key={r.k}>
                  <dt>{r.k}</dt>
                  <dd>{r.v}</dd>
                </Fragment>
              ))}
            </dl>
          </div>

          <div className="box lab-readout">
            <div className="box-bar">
              <span>Contents</span>
              <b>Measured</b>
            </div>
            <div className="readout-grid">
              {READOUT.map((r) => (
                <div key={r.unit} className="readout-cell">
                  <div className="readout-value">
                    {r.value} <span className="readout-unit">{r.unit}</span>
                  </div>
                  <p className="readout-note">{r.note}</p>
                </div>
              ))}
            </div>
          </div>
        </Motion.div>
      </section>

      {/* ══ Fig. 1 — the cryostat, walked stage by stage ══ */}
      <section className="cryo-section" id="lab-cryostat">
        <FigureHead
          n="2"
          label="The machine"
          title="Inside a quantum computer: a journey to 10 millikelvin"
          lede="A qubit is not just an idea. It is a real circuit, and it only behaves quantumly when almost all heat is gone. Scroll to ride down through the fridge that makes that possible, one stage colder at a time."
        />
        <div className="cryo-layout">
          <div className="cryo-sticky">
            <Motion.div
              className="cryo-frame"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
            >
              <div className="cryo-viewport">
                <LazyMount fallback={<div className="cryo-stage-placeholder" />}>
                  <Suspense fallback={<div className="cryo-stage-placeholder" />}>
                    <Cryostat3D active={active} />
                  </Suspense>
                </LazyMount>
                {/* aria-hidden: the stage log below carries the same text, so
                    this would otherwise read every stage twice. */}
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
              <p className="fig-caption cryo-caption">
                <b>Fig. 1</b> A dilution refrigerator, the machine that keeps superconducting
                qubits cold. It has six stages, each colder than the one above. The pulse tube is on
                the right and the pumping line on the left. Control cables are clamped to every
                plate. At the bottom sits the quantum processor, at 10 mK.
              </p>
            </Motion.div>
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

      {/* ══ Fig. 2 — apparatus ══ */}
      <Motion.section className="lab-section" id="lab-tools" {...reveal}>
        <FigureHead
          n="3"
          label="The tools"
          title="Every idea comes with a tool to test it"
          lede="Reading about a qubit is a start. Changing one and seeing what happens is how it sticks. These six tools are real: the simulators do the actual quantum math, and the compiler runs actual Python."
        />
        <div className="box">
          <div className="box-bar">
            <span>Fig. 2 · Your workbench</span>
            <b>6 panels</b>
          </div>
          <div className="apparatus-grid">
            {APPARATUS.map((a) => (
              <article key={a.panel} className="apparatus">
                <div className="apparatus-head">
                  <span className="apparatus-figure"><FigureGlyph name={a.figure} /></span>
                  <h3 className="apparatus-title">{a.title}</h3>
                  <span className="apparatus-panel">({a.panel})</span>
                </div>
                <p className="apparatus-body">{a.body}</p>
              </article>
            ))}
          </div>
        </div>
      </Motion.section>

      {/* ══ Fig. 3 — the Bloch sphere ══ */}
      <Motion.section className="lab-section" id="lab-demo" {...reveal}>
        <div className="demo-split">
          <div className="demo-copy">
            <FigureHead
              n="4"
              label="Your first qubit"
              title="A qubit is not a bit that hasn't decided yet"
              lede="Here is one. Drag the arrow on the sphere and watch the measurement odds change."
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
              The angle <MathText value="\theta" /> (up and down) sets how likely you are to measure
              0 or 1. The angle <MathText value="\varphi" /> (around the equator) is the phase. Phase
              never shows up in the odds of a single measurement. Yet it is exactly what quantum
              algorithms use to make wrong answers cancel and right answers grow.
            </p>
            <p className="lab-prose">
              The same math runs under every simulation on the platform. This sphere is where the
              story of every algorithm begins.
            </p>
            <Link to="/sandbox" className="lab-link">
              Build a full circuit <ArrowRight size={14} />
            </Link>
          </div>

          <div className="demo-stage">
            <div className="box demo-figure">
              <div className="box-bar">
                <span>Fig. 3, Bloch sphere</span>
                <b>Interactive</b>
              </div>
              <div className="demo-figure-body">
                <LazyMount fallback={<div className="bloch-placeholder" />}>
                  <Suspense fallback={<div className="bloch-placeholder" />}>
                    <QubitPlayground />
                  </Suspense>
                </LazyMount>
              </div>
              <p className="fig-caption">
                <b>Fig. 3</b> One qubit on the Bloch sphere. Tilting the arrow up or down changes
                the odds of measuring 0 or 1. Turning it around the equator changes only the phase.
              </p>
            </div>
          </div>
        </div>
      </Motion.section>

      {/* ══ Fig. 4 — the compiler ══ */}
      <Motion.section className="lab-section" id="lab-execution" {...reveal}>
        <div className="demo-split demo-split--flip">
          <div className="demo-copy">
            <FigureHead
              n="5"
              label="Real code"
              title="Write quantum code in Qiskit. Watch it actually run."
              lede="No canned answers. Your program runs in a sandbox with the real quantum libraries installed."
            />
            <p className="lab-prose">
              At some point every learner wants to stop dragging gates and start writing programs.
              When you reach that point, open the compiler. Your code runs on our server with
              Qiskit, Qiskit Aer, PennyLane and Cirq. You get back exactly what those libraries
              print, the error when something breaks, and your Matplotlib plots.
            </p>
            <p className="lab-prose">
              Want an answer instantly instead? The drag-and-drop sandbox builds the same circuits
              and simulates them right in your browser.
            </p>
            <div className="box spec-list">
              <div className="spec">
                <span className="spec-key">Backend</span>
                <span className="spec-val">Stim · Qiskit · Aer</span>
              </div>
              <div className="spec">
                <span className="spec-key">Client</span>
                <span className="spec-val">JS state vector</span>
              </div>
              <div className="spec">
                <span className="spec-key">Access</span>
                <span className="spec-val">Sign-in required</span>
              </div>
            </div>
            <Link to="/compiler" className="lab-link">
              Open the compiler <ArrowRight size={14} />
            </Link>
          </div>

          <div className="demo-stage">
            <div className="box term">
              <div className="box-bar">
                <span className="term-tabs">
                  <span className="term-tab is-active">bell_state.py</span>
                  <span className="term-tab">grover.py</span>
                </span>
                <b>Qiskit-Aer</b>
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
                <b>Fig. 4</b> Two entangled qubits (a Bell state), measured 1024 times. You only
                ever see 00 or 11. The outcomes 01 and 10 never appear, because the two qubits
                always agree.
              </p>
            </div>
          </div>
        </div>
      </Motion.section>

      {/* ══ Fig. 5 — curriculum ══ */}
      <Motion.section className="lab-section" id="lab-curriculum" {...reveal}>
        <FigureHead
          n="6"
          label="The path"
          title="From one qubit to the edge of quantum research"
          lede="Every good story has an order. Each track picks up where the last one ended, and tells you up front what it expects you to know."
        />
        <div className="box">
          <div className="box-bar">
            <span>Table 1 · Your route</span>
            <b>{TOTAL_LESSONS} lessons · {TRACKS.length} tracks</b>
          </div>
          <table className="track-table">
            <thead>
              <tr>
                <th className="track-mark" aria-label="Track" />
                <th>Track</th>
                <th>Length</th>
                <th>Scope</th>
                <th>Assumes</th>
              </tr>
            </thead>
            <tbody>
              {CURRICULUM.map((t) => (
                <tr key={t.track} className={`track--${t.css}`}>
                  <td className="track-mark"><span /></td>
                  <td className="track-name">{t.label}</td>
                  <td className="track-count">{t.count}</td>
                  <td className="track-scope">{t.scope}</td>
                  <td className="track-prereq">{t.prereq}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Motion.section>

      {/* ══ Closing ══ */}
      <Motion.section className="box lab-close" id="lab-start" {...reveal}>
        <h2 className="lab-close-title">Your story starts with one qubit</h2>
        <p className="lab-close-body">
          The universe has been uncertain all along. Now you get to understand it, and build with
          it. Open the first lesson, or jump into the sandbox and drop a Hadamard gate on a qubit
          to see what happens. Both are free, and neither needs an account.
        </p>
        <div className="lab-actions lab-actions--center">
          <Link to="/lesson/qubits_states" className="lab-btn">
            Begin the first chapter <ArrowRight size={16} />
          </Link>
          <Link to="/sandbox" className="lab-link">
            Open the sandbox <ArrowRight size={14} />
          </Link>
        </div>
      </Motion.section>
    </div>
  )
}
