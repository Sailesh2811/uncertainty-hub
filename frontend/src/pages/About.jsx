import { useEffect, useRef, useState, useCallback, Fragment, lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion } from 'framer-motion'
import { ArrowRight, ArrowDown } from 'lucide-react'
import MathText from '../components/MathText.jsx'
import SectionRail from '../components/SectionRail.jsx'
import CoverScene from '../components/CoverScene.jsx'
import { STAGES } from '../lib/cryostatStages'
import './About.css'

// Three.js is by far the heaviest dependency in the app, and both figures that
// use it sit below the fold on what is also the landing page. Splitting them
// out keeps the abstract and the record card painting on the first chunk; the
// apparatus streams in behind. Same treatment as the hero figure on /learn.
const Cryostat3D = lazy(() => import('../components/Cryostat3D'))
const QubitPlayground = lazy(() => import('../components/QubitPlayground'))
import { BRAND_NAME, PRODUCT_NAME, TAGLINE } from '../lib/branding.js'
import { TRACKS } from '../lib/lessons.js'

/**
 * About — written as a figure-led paper rather than a product page.
 *
 * The conversion skeleton is conventional on purpose (hero → evidence →
 * apparatus → live demonstration → curriculum → call to action), but every
 * surface speaks the vernacular of an experimental physics lab: numbered
 * figures in ruled boxes with labelled header bars, quantities carrying
 * units, captions under the visuals, prose in the serif reading voice.
 */

const reveal = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-70px' },
  transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
}

// ── The record card: a paper's metadata block, above the abstract ──
const RECORD = [
  { k: 'Subject', v: 'Quantum computing' },
  { k: 'Level', v: 'Undergraduate to research' },
  { k: 'Method', v: 'Theory, math, live simulation, quizzes' },
  { k: 'Toolchain', v: 'Qiskit · Stim · PennyLane · Cirq' },
  { k: 'Assumes', v: 'Complex numbers and basic matrix algebra' },
]

// The left-gutter rail: one rule per figure, in reading order. Ids live on the
// <section> elements below; the labels are the figure labels, shortened.
const RAIL = [
  { id: 'lab-cover', label: 'Cover' },
  { id: 'lab-abstract', label: 'Abstract' },
  { id: 'lab-cryostat', label: 'Apparatus' },
  { id: 'lab-tools', label: 'Tools' },
  { id: 'lab-demo', label: 'Demonstration' },
  { id: 'lab-execution', label: 'Execution' },
  { id: 'lab-curriculum', label: 'Curriculum' },
  { id: 'lab-start', label: 'Start' },
]

const TOTAL_LESSONS = TRACKS.reduce((n, t) => n + t.lessons.length, 0)

// ── Measured quantities, not marketing counters. Units carry the meaning. ──
const READOUT = [
  { value: String(TOTAL_LESSONS), unit: 'lessons', note: 'theory, math, simulation, and a quiz in each' },
  { value: '24', unit: 'projects', note: 'guided builds, each with a code walkthrough' },
  { value: '5', unit: 'engines', note: 'Stim · Qiskit · Aer · PennyLane · Cirq' },
  { value: '6', unit: 'qubits max', note: 'simulated in your browser, nothing to install' },
]

const APPARATUS = [
  {
    panel: 'a',
    title: 'Per-lesson simulators',
    body: 'Each topic gets a simulator built for that topic alone. A JavaScript state-vector engine runs in your browser so results appear instantly, and a Stim + Qiskit backend picks up the circuits that are too heavy to solve locally.',
    figure: 'Bloch',
  },
  {
    panel: 'b',
    title: 'Circuit sandbox',
    body: 'Build circuits one gate at a time. The state vector, the measurement probabilities, and each qubit’s Bloch vector update the moment you drop a gate, and the matching Qiskit code exports in one click.',
    figure: 'Circuit',
  },
  {
    panel: 'c',
    title: 'Python compiler',
    body: 'A Monaco editor that runs real Qiskit, PennyLane, and Cirq code on the server, inside a sandboxed worker. You get the real output back — printed text, error tracebacks, and Matplotlib plots — exactly as if you had run it on your own machine.',
    figure: 'Terminal',
  },
  {
    panel: 'd',
    title: 'Project environments',
    body: 'Twenty-four builds, starting with a quantum random-number generator and ending at surface-code error correction. Each one pairs a live lab with a step-by-step code track.',
    figure: 'Flask',
  },
  {
    panel: 'e',
    title: 'Research notebook',
    body: 'A block-based workspace where writing, math, runnable code, and circuit diagrams sit in the same document, so your reasoning stays next to the experiment it explains.',
    figure: 'Notebook',
  },
  {
    panel: 'f',
    title: 'Structured tracks',
    body: 'Four tracks that run from first principles to open research questions. Every lesson follows the same shape: the intuition, then the math, then a simulation you can change, then a check that it stuck.',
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
        <span className="fig-n">Fig.&nbsp;{n}</span>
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
            A quantum computing course you can <em>run</em>.
          </h1>
          <p className="lab-cover-lede">
            Every topic arrives as three things at once: the physics in plain language, the
            mathematics written out rather than waved at, and a simulator you can pull apart in
            the browser. Nothing here is a diagram of a result — the state vectors are computed
            live while you watch.
          </p>
          <p className="lab-cover-lede lab-cover-lede--sub">
            You start at what a qubit physically is and finish at error correction, fault
            tolerance, and quantum machine learning — {TOTAL_LESSONS} lessons, 24 projects, and a
            Python compiler that runs real Qiskit. Free to read, no account needed to begin.
          </p>
          <div className="lab-actions">
            <Link to="/lesson/qubits_states" className="lab-btn">
              Start the first lesson <ArrowRight size={16} />
            </Link>
            <Link to="/learn" className="lab-link">
              See the syllabus <ArrowRight size={14} />
            </Link>
          </div>

          <button
            type="button"
            className="lab-cover-cue"
            onClick={() => {
              document.getElementById('lab-abstract')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }}
          >
            <span>Scroll to begin</span>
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
            {BRAND_NAME} · {PRODUCT_NAME}
          </div>
          <h1 className="lab-title">
            Quantum computing is
            <em> physics</em>, not just math. We teach it that way.
          </h1>
          <p className="lab-abstract">
            A qubit is not an idea that happens to need hardware. It is a superconducting circuit
            held ten millikelvin above absolute zero, and nearly everything hard about quantum
            computing follows from that one fact. {PRODUCT_NAME} teaches both sides at once: every
            concept comes with the theory, the equations, and a live simulation you can pull apart.
          </p>
          <div className="lab-actions">
            <Link to="/lesson/qubits_states" className="lab-btn">
              Start the first lesson <ArrowRight size={16} />
            </Link>
            <Link to="/projects" className="lab-link">
              Browse projects <ArrowRight size={14} />
            </Link>
          </div>
          <p className="cryo-cue">
            <ArrowDown size={13} /> Scroll down to travel through the fridge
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
        <div className="cryo-layout">
          <div className="cryo-sticky">
            <Motion.div
              className="cryo-frame"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
            >
              <div className="cryo-viewport">
                <Suspense fallback={<div className="cryo-stage-placeholder" />}>
                  <Cryostat3D active={active} />
                </Suspense>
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
                <b>Fig. 1</b> Six cooling stages inside the vacuum chamber, with plate radii drawn
                to scale. Pulse tube on the right, still pumping line on the left, control cables
                clamped and heat-sunk at every plate. The dilution column runs down the middle to
                the processor at 10 mK.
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
          n="2"
          label="Apparatus"
          title="What you get to work with"
          lede="Six tools, each doing one job well. Nothing here is a mockup: the simulators run real state-vector math, and the compiler runs real Python."
        />
        <div className="box">
          <div className="box-bar">
            <span>Fig. 2 — Instrument inventory</span>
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
              n="3"
              label="Demonstration"
              title="A qubit is not a bit that hasn't decided yet"
              lede="Drag the sphere to move the state vector, and watch the measurement probabilities react."
            />
            <p className="lab-prose">
              Any pure single-qubit state is one point on the surface of the Bloch sphere:
            </p>
            <MathText
              block
              value="\ket{\psi} = \cos\!\left(\tfrac{\theta}{2}\right)\ket{0} + e^{i\varphi}\sin\!\left(\tfrac{\theta}{2}\right)\ket{1}"
              className="lab-eq-display"
            />
            <p className="lab-prose">
              The polar angle <MathText value="\theta" /> sets how likely each measurement outcome
              is. The azimuthal angle <MathText value="\varphi" /> carries the relative phase. Phase
              has no classical equivalent and never shows up in the probabilities at all — yet it is
              exactly what interference algorithms push around.
            </p>
            <p className="lab-prose">
              This is the same math running under every simulation on the platform.
            </p>
            <Link to="/sandbox" className="lab-link">
              Build a full circuit <ArrowRight size={14} />
            </Link>
          </div>

          <div className="demo-stage">
            <div className="box demo-figure">
              <div className="box-bar">
                <span>Fig. 3 — Bloch sphere</span>
                <b>Interactive</b>
              </div>
              <div className="demo-figure-body">
                <Suspense fallback={<div className="bloch-placeholder" />}>
                  <QubitPlayground />
                </Suspense>
              </div>
              <p className="fig-caption">
                <b>Fig. 3</b> A pure single-qubit state on the Bloch sphere. The polar angle sets
                the measurement odds; the azimuth carries the relative phase.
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
              n="4"
              label="Execution"
              title="Your Python runs. Actually runs."
              lede="No canned answers — a sandboxed worker process with the real libraries installed."
            />
            <p className="lab-prose">
              Code you send from the compiler runs on the server against Qiskit, Qiskit-Aer,
              PennyLane, and Cirq, and you get back whatever those libraries produce: printed output,
              a traceback when you get it wrong, and Matplotlib figures drawn inline. When you want
              the answer immediately instead, the drag-and-drop sandbox builds the same circuits
              with a state-vector engine right in your browser.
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
                <b>Fig. 4</b> A Bell state over 1024 shots. The outcomes 01 and 10 never appear —
                the two qubits always agree.
              </p>
            </div>
          </div>
        </div>
      </Motion.section>

      {/* ══ Fig. 5 — curriculum ══ */}
      <Motion.section className="lab-section" id="lab-curriculum" {...reveal}>
        <FigureHead
          n="5"
          label="Curriculum"
          title="One ordered path, with the prerequisites spelled out"
          lede="The order matters. Each track builds on the one before it, and tells you what it expects you to know."
        />
        <div className="box">
          <div className="box-bar">
            <span>Table 1 — Track sequence</span>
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
        <h2 className="lab-close-title">Start at ten millikelvin</h2>
        <p className="lab-close-body">
          Open the first lesson, or go straight to the sandbox and drop a Hadamard gate on a qubit to
          see what it does. Both are free, and neither needs an account.
        </p>
        <div className="lab-actions lab-actions--center">
          <Link to="/lesson/qubits_states" className="lab-btn">
            Start the first lesson <ArrowRight size={16} />
          </Link>
          <Link to="/sandbox" className="lab-link">
            Open the sandbox <ArrowRight size={14} />
          </Link>
        </div>
      </Motion.section>
    </div>
  )
}
