import { useEffect, useRef, useState, useCallback, Fragment } from 'react'
import { Link } from 'react-router-dom'
// Aliased to a capitalized name: the project's no-unused-vars only tracks
// capitalized identifiers as JSX components.
import { motion as Motion } from 'framer-motion'
import { ArrowRight, ArrowDown } from 'lucide-react'
import Cryostat3D from '../components/Cryostat3D'
import { STAGES } from '../lib/cryostatStages'
import QubitPlayground from '../components/QubitPlayground'
import './About.css'
import { BRAND_NAME, PRODUCT_NAME } from '../lib/branding.js'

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
  { k: 'Subject', v: 'Superconducting quantum computation' },
  { k: 'Level', v: 'Undergraduate through research' },
  { k: 'Method', v: 'Theory, formalism, live simulation, assessment' },
  { k: 'Toolchain', v: 'Qiskit · Stim · PennyLane · Cirq' },
  { k: 'Assumes', v: 'Linear algebra and complex numbers' },
]

// ── Measured quantities, not marketing counters. Units carry the meaning. ──
const READOUT = [
  { value: '26', unit: 'lessons', note: 'theory, mathematics, simulation, assessment' },
  { value: '24', unit: 'projects', note: 'guided builds with paired code tracks' },
  { value: '5', unit: 'engines', note: 'Stim · Qiskit · Aer · PennyLane · Cirq' },
  { value: '6', unit: 'qubits max', note: 'in-browser state-vector sandbox' },
]

const APPARATUS = [
  {
    panel: 'a',
    title: 'Per-lesson simulators',
    body: 'Every topic ships an instrument built for it alone. A pure-JavaScript state-vector engine runs in the browser for instant response, and a Stim + Qiskit backend takes the circuits too heavy to solve locally.',
    figure: 'Bloch',
  },
  {
    panel: 'b',
    title: 'Circuit sandbox',
    body: 'Assemble circuits gate by gate. The statevector, measurement probabilities, and per-qubit Bloch vectors recompute on every placement, and the equivalent Qiskit source exports in one action.',
    figure: 'Circuit',
  },
  {
    panel: 'c',
    title: 'Python compiler',
    body: 'A Monaco editor executing real Qiskit, PennyLane, and Cirq server-side in a sandboxed worker. It returns genuine stdout and Matplotlib figures — the same output you would get from a local install.',
    figure: 'Terminal',
  },
  {
    panel: 'd',
    title: 'Project environments',
    body: 'Twenty-four builds running from a first quantum random-number generator through to surface-code error correction, each pairing a live laboratory with a stepwise code track.',
    figure: 'Flask',
  },
  {
    panel: 'e',
    title: 'Research notebook',
    body: 'A block-based workspace mixing prose, mathematics, runnable code, and circuit diagrams, so the reasoning behind an experiment stays attached to the experiment itself.',
    figure: 'Notebook',
  },
  {
    panel: 'f',
    title: 'Structured tracks',
    body: 'Four sequences from first principles to open research problems. Each lesson moves through intuition, mathematical foundation, manipulable simulation, and a check on understanding.',
    figure: 'Layers',
  },
]

const CURRICULUM = [
  {
    key: 'beginner',
    label: 'Beginner',
    count: '5 lessons',
    scope: 'Qubits and state vectors, single-qubit gates, superposition, entanglement, measurement.',
    prereq: 'Complex numbers and basic linear algebra.',
  },
  {
    key: 'intermediate',
    label: 'Intermediate',
    count: '10 lessons',
    scope: 'Multi-qubit registers, the quantum Fourier transform, Grover search, noise models, error correction.',
    prereq: 'The beginner track, or equivalent familiarity with Dirac notation.',
  },
  {
    key: 'advanced',
    label: 'Advanced',
    count: '5 lessons',
    scope: 'QAOA, Shor factoring, phase estimation, Hamiltonian simulation, surface codes.',
    prereq: 'Comfort with unitary operators and computational complexity.',
  },
  {
    key: 'research',
    label: 'Research',
    count: '6 studios',
    scope: 'Quantum machine learning, variational algorithms, quantum chemistry, fault tolerance, pulse control.',
    prereq: 'Working knowledge of the advanced track and its mathematics.',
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
      {/* ══ Hero: title, abstract, and the record card ══ */}
      <section className="lab-hero">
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
            Quantum computing is a
            <em> physical </em>
            discipline. We teach it that way.
          </h1>
          <p className="lab-abstract">
            A qubit is not an abstraction that happens to need hardware. It is a superconducting
            circuit held ten millikelvin above absolute zero, and almost everything difficult about
            quantum computing follows from that fact. {PRODUCT_NAME} pairs the mathematics with the
            machine: every concept arrives with its theory, its formalism, and a live simulation you
            can take apart.
          </p>
          <div className="lab-actions">
            <Link to="/lesson/qubits_states" className="lab-btn">
              Begin the first lesson <ArrowRight size={16} />
            </Link>
            <Link to="/projects" className="lab-link">
              Browse projects <ArrowRight size={14} />
            </Link>
          </div>
          <p className="cryo-cue">
            <ArrowDown size={13} /> Scroll to descend the refrigerator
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
      <section className="cryo-section">
        <div className="cryo-layout">
          <div className="cryo-sticky">
            <Motion.div
              className="cryo-frame"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
            >
              <div className="cryo-viewport">
                <Cryostat3D active={active} />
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
                <b>Fig. 1</b> Six cooling stages inside the vacuum chamber, plate radii to scale.
                Pulse tube at right, still pumping line at left, control looms clamped and heat-sunk
                at every plate. The dilution column runs down the axis to the processor at 10 mK.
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
      <Motion.section className="lab-section" {...reveal}>
        <FigureHead
          n="2"
          label="Apparatus"
          title="What you get to work with"
          lede="Six instruments, each doing one job well. Nothing here is a mockup — the simulators run real state-vector mathematics and the compiler runs real Python."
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
      <Motion.section className="lab-section" {...reveal}>
        <div className="demo-split">
          <div className="demo-copy">
            <FigureHead
              n="3"
              label="Demonstration"
              title="A qubit is not a bit that hasn't decided yet"
              lede="Drag the sphere to steer the state vector and watch the measurement probabilities respond."
            />
            <p className="lab-prose">
              Any pure single-qubit state is a point on the surface of the Bloch sphere, written{' '}
              <code className="lab-eq">|ψ⟩ = cos(θ/2)|0⟩ + e^(iφ)·sin(θ/2)|1⟩</code>. The polar angle
              θ fixes how the measurement outcome is weighted between the poles; the azimuthal angle φ
              carries relative phase, which has no classical counterpart and does not show up in the
              probabilities at all — yet it is precisely what interference algorithms manipulate.
            </p>
            <p className="lab-prose">
              This is the same mathematics running underneath every simulation on the platform.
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
                <QubitPlayground />
              </div>
              <p className="fig-caption">
                <b>Fig. 3</b> Pure single-qubit state on the Bloch sphere. Polar angle sets the
                measurement weighting; azimuth carries relative phase.
              </p>
            </div>
          </div>
        </div>
      </Motion.section>

      {/* ══ Fig. 4 — the compiler ══ */}
      <Motion.section className="lab-section" {...reveal}>
        <div className="demo-split demo-split--flip">
          <div className="demo-copy">
            <FigureHead
              n="4"
              label="Execution"
              title="Your Python runs. Actually runs."
              lede="Not a scripted response — a sandboxed worker process with the real toolchain installed."
            />
            <p className="lab-prose">
              Code submitted from the compiler executes server-side against Qiskit, Qiskit-Aer,
              PennyLane, and Cirq, and returns whatever those libraries produce: standard output,
              tracebacks when you get it wrong, and Matplotlib figures rendered inline. The
              drag-and-drop sandbox mirrors the same circuits with an in-browser state-vector engine
              when you want the answer immediately.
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
                  <span className="tk-cm"># Maximally entangled two-qubit state</span>{'\n'}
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
                <b>Fig. 4</b> Bell state over 1024 shots. Outcomes 01 and 10 never occur — the
                two qubits are perfectly correlated.
              </p>
            </div>
          </div>
        </div>
      </Motion.section>

      {/* ══ Fig. 5 — curriculum ══ */}
      <Motion.section className="lab-section" {...reveal}>
        <FigureHead
          n="5"
          label="Curriculum"
          title="An ordered path, with stated prerequisites"
          lede="The sequence matters. Each track assumes the one before it and says so plainly."
        />
        <div className="box">
          <div className="box-bar">
            <span>Table 1 — Track sequence</span>
            <b>26 lessons · 4 tracks</b>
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
                <tr key={t.key} className={`track--${t.key}`}>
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
      <Motion.section className="box lab-close" {...reveal}>
        <h2 className="lab-close-title">Start at ten millikelvin</h2>
        <p className="lab-close-body">
          Open the first lesson, or go straight to the sandbox and put a Hadamard on a qubit to see
          what happens. Both are free, and neither needs an account.
        </p>
        <div className="lab-actions lab-actions--center">
          <Link to="/lesson/qubits_states" className="lab-btn">
            Begin the first lesson <ArrowRight size={16} />
          </Link>
          <Link to="/sandbox" className="lab-link">
            Open the sandbox <ArrowRight size={14} />
          </Link>
        </div>
      </Motion.section>
    </div>
  )
}
