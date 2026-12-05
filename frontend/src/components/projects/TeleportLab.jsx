import { useMemo, useState } from 'react'
import {
  Send, Dices, RotateCcw, Compass, Wand2, ArrowLeft, ArrowRight, Check,
  Target, Radio, ShieldCheck, SlidersHorizontal, Shuffle,
} from 'lucide-react'
import {
  blochVector, sourceState, teleportBranches, sampleBranch, runTeleports,
} from '../../lib/quantum/teleportation.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the Quantum Teleportation project.
//
// The old lab drew two random bits and then copied Alice's probabilities onto
// Bob's side: nothing was teleported, the result was asserted. It also showed
// only P(0) and P(1), which a Z correction does not change, so half of Bob's
// job was invisible. The bench now runs the protocol on the simulator
// (lib/quantum/teleportation.js) and shows states as Bloch coordinates, where
// a Z flips x and y and an X flips y and z, so both corrections can be seen.
//
// Two modules, laid out like the QRNG and Bell benches:
//
//   1. **Pick the state**: θ and φ for RY(θ) then RZ(φ) on q0, with presets.
//   2. **Teleport**: the drawn three-qubit circuit, Bob's two corrections as
//      switches, one run in detail, and many runs checked the way code step 4
//      checks them (undo the preparation on q2, count how often it reads 0).
//
// Same convention as the code track: angles are RY/RZ angles, bits are m0
// (from q0) and m1 (from q1), Bob applies X if m1 = 1 and then Z if m0 = 1.

const SHOT_MIN = 64
const SHOT_MAX = 4096
const SHOT_STEP = 64
const DEG = Math.PI / 180
const OUTCOMES = ['00', '01', '10', '11']

const STAGES = [
  { id: 'state', label: 'Pick the state' },
  { id: 'teleport', label: 'Teleport' },
]

const PRESETS = [
  { id: 'zero', label: '|0⟩', theta: 0, phi: 0 },
  { id: 'one', label: '|1⟩', theta: 180, phi: 0 },
  { id: 'plus', label: '|+⟩', theta: 90, phi: 0 },
  { id: 'plusi', label: '|+i⟩', theta: 90, phi: 90 },
  { id: 'code', label: 'Code track (θ = 1.0 rad)', theta: 1 / DEG, phi: 0 },
]

const fmtSigned = (v, d = 2) => `${v < -5e-4 ? '−' : v > 5e-4 ? '+' : ''}${Math.abs(v).toFixed(d)}`
const pct = (v) => `${(v * 100).toFixed(1)}%`
const fmtDeg = (v) => `${Math.round(v)}°`

/** Bob's correction for an outcome, in the order he applies it. */
function correctionName(m0, m1, on) {
  const parts = []
  if (m1) parts.push(on.x ? 'X' : 'X (switched off)')
  if (m0) parts.push(on.z ? 'Z' : 'Z (switched off)')
  return parts.length ? parts.join(' then ') : 'nothing'
}

/** cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩, written out in plain text. */
function ketText(thetaDeg, phiDeg) {
  const a = Math.cos((thetaDeg * DEG) / 2)
  const b = Math.sin((thetaDeg * DEG) / 2)
  if (b < 5e-4) return '|0⟩'
  if (a < 5e-4) return '|1⟩'
  const p = ((Math.round(phiDeg) % 360) + 360) % 360
  if (p === 0) return `${a.toFixed(3)}|0⟩ + ${b.toFixed(3)}|1⟩`
  if (p === 180) return `${a.toFixed(3)}|0⟩ − ${b.toFixed(3)}|1⟩`
  return `${a.toFixed(3)}|0⟩ + ${b.toFixed(3)}·e^(i${p}°)|1⟩`
}

function BlochBars({ title, vec, note }) {
  return (
    <div className="tele-bloch">
      <span className="qrng-stream-label">{title}</span>
      <ul className="bell-corr">
        {['x', 'y', 'z'].map((k) => (
          <li key={k}>
            <span className="bell-corr-label">{k}</span>
            <span className="bell-corr-track">
              <span
                className={`bell-corr-fill${vec[k] < 0 ? ' is-neg' : ''}`}
                style={{ width: `${Math.abs(vec[k]) * 50}%`, [vec[k] < 0 ? 'right' : 'left']: '50%' }}
              />
            </span>
            <span className="bell-corr-val">{fmtSigned(vec[k])}</span>
          </li>
        ))}
      </ul>
      {note && <span className="tele-bloch-note">{note}</span>}
    </div>
  )
}

/* The protocol as a circuit. Wires at three heights; the two classical bits
   leave the measurements as double lines and drop onto Bob's corrections. The
   corrections are switches: dashed when off, filled when on, and outlined in
   the level colour on the run where their bit fired. */
function TeleportCircuit({ on, onToggle, last }) {
  const Y = [34, 88, 142]
  const fired = { x: last?.m1 === 1, z: last?.m0 === 1 }
  const gate = (x, y, label, extra = '') => (
    <g className={`tele-gate${extra}`}>
      <rect x={x - 17} y={y - 17} width="34" height="34" rx="6" />
      <text x={x} y={y + 5} textAnchor="middle">{label}</text>
    </g>
  )
  const meter = (x, y) => (
    <g className="tele-gate tele-meter">
      <rect x={x - 17} y={y - 17} width="34" height="34" rx="6" />
      <path d={`M ${x - 10} ${y + 7} A 11 11 0 0 1 ${x + 10} ${y + 7}`} />
      <line x1={x} y1={y + 7} x2={x + 7} y2={y - 7} />
    </g>
  )
  // A classical wire is drawn as a double line: a thick stroke with a thin
  // stroke of the card colour down its middle.
  const classical = (d, hot) => (
    <g className={`tele-classical${hot ? ' is-hot' : ''}`}>
      <path d={d} />
      <path className="tele-classical-gap" d={d} />
    </g>
  )
  const toggle = (key, x, y, label, bit) => (
    <g
      className={`tele-gate tele-toggle${on[key] ? ' is-on' : ''}${on[key] && fired[key] ? ' is-fired' : ''}`}
      role="button"
      tabIndex={0}
      aria-pressed={on[key]}
      aria-label={`${label} correction on q2, applied when ${bit} = 1`}
      onClick={() => onToggle(key)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(key) } }}
    >
      <title>{`${label} correction: ${on[key] ? 'on' : 'off'}. Click to switch.`}</title>
      <rect x={x - 17} y={y - 17} width="34" height="34" rx="6" />
      <text x={x} y={y + 5} textAnchor="middle">{label}</text>
    </g>
  )

  return (
    <div className="tele-circuit">
      <svg viewBox="0 0 600 176" role="group" aria-label="Three-qubit teleportation circuit">
        {/* wire labels */}
        {['q0 Alice', 'q1 Alice', 'q2 Bob'].map((t, i) => (
          <text key={t} className="tele-label" x="4" y={Y[i] + 4}>{t}</text>
        ))}
        {/* quantum wires: q0 and q1 end at their measurements */}
        <line className="tele-wire" x1="70" y1={Y[0]} x2="400" y2={Y[0]} />
        <line className="tele-wire" x1="70" y1={Y[1]} x2="400" y2={Y[1]} />
        <line className="tele-wire" x1="70" y1={Y[2]} x2="590" y2={Y[2]} />

        {/* classical bits: m1 to X, m0 to Z */}
        {classical(`M 417 ${Y[1]} H 470 V ${Y[2] - 17}`, last?.m1 === 1)}
        {classical(`M 417 ${Y[0]} H 540 V ${Y[2] - 17}`, last?.m0 === 1)}
        <text className="tele-bit" x="444" y={Y[1] - 6}>m1</text>
        <text className="tele-bit" x="444" y={Y[0] - 6}>m0</text>

        {/* the state to send */}
        <g className="tele-gate tele-prep">
          <rect x="78" y={Y[0] - 17} width="46" height="34" rx="6" />
          <text x="101" y={Y[0] + 5} textAnchor="middle">ψ</text>
        </g>
        {/* Bell pair: H on q1, CNOT q1 → q2 */}
        {gate(160, Y[1], 'H')}
        <line className="tele-link" x1="220" y1={Y[1]} x2="220" y2={Y[2] + 12} />
        <circle className="tele-dot" cx="220" cy={Y[1]} r="5" />
        <circle className="tele-target" cx="220" cy={Y[2]} r="12" />
        <line className="tele-link" x1="208" y1={Y[2]} x2="232" y2={Y[2]} />
        {/* Alice's Bell measurement: CNOT q0 → q1, H on q0, measure both */}
        <line className="tele-link" x1="285" y1={Y[0]} x2="285" y2={Y[1] + 12} />
        <circle className="tele-dot" cx="285" cy={Y[0]} r="5" />
        <circle className="tele-target" cx="285" cy={Y[1]} r="12" />
        <line className="tele-link" x1="273" y1={Y[1]} x2="297" y2={Y[1]} />
        {gate(345, Y[0], 'H')}
        {meter(400, Y[0])}
        {meter(400, Y[1])}
        {/* Bob's corrections */}
        {toggle('x', 470, Y[2], 'X', 'm1')}
        {toggle('z', 540, Y[2], 'Z', 'm0')}

        <text className="tele-stage" x="101" y="170" textAnchor="middle">state</text>
        <text className="tele-stage" x="190" y="170" textAnchor="middle">Bell pair</text>
        <text className="tele-stage" x="345" y="170" textAnchor="middle">Bell measurement</text>
        <text className="tele-stage" x="505" y="170" textAnchor="middle">Bob corrects</text>
      </svg>
    </div>
  )
}

export default function TeleportLab() {
  const [stage, setStage] = useState('state')
  const [theta, setTheta] = useState(1 / DEG) // degrees; opens on the code track's state
  const [phi, setPhi] = useState(0)
  const [on, setOn] = useState({ x: true, z: true })
  const [shots, setShots] = useState(1024)
  const [last, setLast] = useState(null)
  const [batch, setBatch] = useState(null)
  const [triedWithout, setTriedWithout] = useState(false)

  const alice = useMemo(() => blochVector(sourceState(theta * DEG, phi * DEG)), [theta, phi])
  const branches = useMemo(() => teleportBranches(theta * DEG, phi * DEG, on), [theta, phi, on])
  const isBasis = Math.abs(alice.z) > 0.999
  const allOn = on.x && on.z
  const missing = useMemo(() => ['x', 'z'].filter((k) => !on[k]).map((k) => k.toUpperCase()), [on])
  const matchRate = batch ? batch.zeros / batch.total : null

  // Any change to the device throws its results away: a run left on screen
  // next to a different state or different corrections reads as theirs.
  function clearRuns() { setLast(null); setBatch(null) }
  function setState(t, p) { setTheta(t); setPhi(p); clearRuns() }
  function randomState() {
    // Uniform over the sphere: cos θ uniform in [−1, 1].
    const t = Math.round(Math.acos(1 - 2 * Math.random()) / DEG)
    const p = Math.round(Math.random() * 360 - 180)
    setState(Math.min(170, Math.max(10, t)), p)
  }
  function toggle(key) { setOn((o) => ({ ...o, [key]: !o[key] })); clearRuns() }

  function teleportOnce() { setLast(sampleBranch(branches)) }
  function teleportMany(n = shots) {
    const run = runTeleports(branches, n)
    setBatch(run)
    if (!allOn) setTriedWithout(true)
  }

  // ── The coach: one next action, read off the current state ──────────────
  const coach = useMemo(() => {
    if (isBasis) {
      return {
        text: 'This is a plain |0⟩ or |1⟩. One ordinary bit could carry it, so it is not a real test. Pick a state that is a mix of both.',
        cta: { label: 'Use a random state', do: 'random' },
        jump: stage === 'teleport' ? 'state' : undefined,
      }
    }
    if (stage === 'state') {
      return {
        text: 'Alice’s qubit q0 holds this state. The steps never look at θ or φ, so they work the same for any state. Next, send it to Bob.',
        jump: 'teleport',
      }
    }
    if (missing.length) {
      const names = missing.join(' and ')
      if (batch) {
        const failing = branches.filter((b) => b.fidelity < 0.999).map((b) => b.key)
        if (!failing.length) {
          return {
            text: `With ${names} switched off, Bob still passed every check. ${names} does not change this state, so there was nothing to fix. Try another state to see the fix matter.`,
            cta: { label: 'Use a random state', do: 'random' },
          }
        }
        return {
          text: `With ${names} switched off, Bob’s qubit comes out wrong on the runs where Alice read ${failing.join(' or ')}. It passed the check in only ${pct(matchRate)} of runs. Bob needs the bits to finish the job. Switch the fix back on.`,
          cta: { label: `Switch on ${names}`, do: 'allOn' },
        }
      }
      return {
        text: `The ${names} fix is off. Press Teleport ${shots.toLocaleString()}× to see which of Alice’s results now go wrong.`,
        cta: { label: `Teleport ${shots.toLocaleString()}×`, do: 'batch' },
      }
    }
    if (!batch) {
      if (!last) {
        return {
          text: 'Press Teleport once. Alice measures her two qubits and sends the two bits. Bob applies the fix those bits call for.',
          cta: { label: 'Teleport once', do: 'once' },
        }
      }
      return {
        text: `Alice got ${last.key}, so Bob applied ${correctionName(last.m0, last.m1, on)}. His qubit now matches the state Alice started with. One run could be luck, so run many and see all four results.`,
        cta: { label: `Teleport ${shots.toLocaleString()}×`, do: 'batch' },
      }
    }
    if (!triedWithout) {
      return {
        text: `Each of Alice’s four results came up about a quarter of the time, and Bob’s qubit passed the check in ${pct(matchRate)} of runs. Now switch off the Z fix to see that her bits matter.`,
        cta: { label: 'Switch off Z', do: 'offZ' },
      }
    }
    return {
      text: 'Teleportation works with both fixes and fails without them. Try a state you did not choose and run it again.',
      cta: { label: 'Use a random state', do: 'random' },
    }
  }, [isBasis, stage, missing, batch, branches, matchRate, shots, last, on, triedWithout])

  function runCoach(cta) {
    if (cta.do === 'random') randomState()
    else if (cta.do === 'allOn') { setOn({ x: true, z: true }); clearRuns() }
    else if (cta.do === 'offZ') toggle('z')
    else if (cta.do === 'once') teleportOnce()
    else if (cta.do === 'batch') teleportMany()
  }

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    'state-changed': Math.abs(theta - 1 / DEG) > 1e-6 || phi !== 0,
    once: !!last,
    many: !!batch,
  })

  const stageDone = {
    state: !isBasis,
    teleport: !!batch && allOn && matchRate > 0.99,
  }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)
  // The tallest bar stops short of the top, so its count fits above it.
  const chartTop = (batch ? Math.max(1, ...batch.counts) : 1) * 1.2

  const stateLamp = isBasis
    ? { tone: 'idle', label: 'Plain 0 or 1' }
    : { tone: 'ok', label: 'Superposition' }

  return (
    <div className="qrng-lab tele-lab">
      {/* ── Console ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Radio size={14} /> Teleporter</span>
          <span className="qrng-lamps">
            <span className={`qrng-lamp is-${stateLamp.tone}`} role="status">
              <span className="qrng-lamp-dot" /> {stateLamp.label}
            </span>
            <span className={`qrng-lamp is-${allOn ? 'ok' : 'warn'}`}>
              <span className="qrng-lamp-dot" /> {allOn ? 'Both fixes on' : `${missing.join(', ')} off`}
            </span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> move the state of Alice’s qubit q0 onto Bob’s qubit q2. You may
            use one shared entangled pair and two ordinary bits. Then check that it arrived.
          </span>
        </p>

        {stage === 'state' ? (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Alice’s state</span>
              <span className="tele-ket">{ketText(theta, phi)}</span>
              <span className="qrng-readout-meta">
                <span className="tele-meta-line">θ = {fmtDeg(theta)} ({(theta * DEG).toFixed(2)} rad)</span>
                <span className="tele-meta-line">φ = {fmtDeg(phi)}</span>
              </span>
            </div>
            <div className="tele-display">
              <BlochBars title="The state of q0 as three numbers (x, y, z)" vec={alice} />
              <span className="qrng-screen-hint">
                A qubit can be measured along three directions: x, y and z. Each measurement
                gives +1 or −1, and each bar is the average. These three numbers are called the
                Bloch coordinates. The chance of reading 0 is {pct((1 + alice.z) / 2)}.
              </span>
            </div>
          </div>
        ) : (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Bob’s qubit passed the check</span>
              <span className="qrng-readout-value">{batch ? pct(matchRate) : '--'}</span>
              <span className="qrng-readout-meta">
                {batch
                  ? <>q2 read 0 in {batch.zeros.toLocaleString()} of {batch.total.toLocaleString()} runs</>
                  : 'No runs yet'}
              </span>
            </div>
            <div className="tele-display">
              <div className="qrng-hist-head">
                <span className="qrng-screen-label">How often Alice read each pair of bits (m0 m1)</span>
              </div>
              <div className="qrng-bars" style={{ '--_bars': 4 }}>
                {OUTCOMES.map((label, i) => {
                  const c = batch?.counts[i] || 0
                  const ok = branches[i].fidelity > 0.999
                  return (
                    <div
                      key={label}
                      className={`qrng-bar-col${c === 0 ? ' is-empty' : ''}${ok ? '' : ' tele-bad'}${last?.key === label ? ' tele-last' : ''}`}
                      title={`${label}: ${c} runs, Bob ${ok ? 'correct' : 'wrong'}`}
                    >
                      <div className="qrng-bar-track">
                        {c > 0 && <span className="qrng-bar-count">{c.toLocaleString()}</span>}
                        <div className="qrng-bar-fill" style={{ height: `${(c / chartTop) * 100}%` }} />
                      </div>
                      <span className="qrng-bar-label">{label}</span>
                    </div>
                  )
                })}
              </div>
              <span className="qrng-screen-hint">
                {batch
                  ? allOn
                    ? 'All four pairs come up about equally often, whatever the state is. So the bits alone tell you nothing about the state.'
                    : 'A red bar is a pair where Bob’s qubit comes out wrong, because the fix it needs is switched off.'
                  : 'Press Teleport many times to fill this chart.'}
              </span>
            </div>
          </div>
        )}

        <div className="qrng-transport">
          <label className="qrng-shots">
            <span>Runs <strong>{shots.toLocaleString()}</strong></span>
            <input
              type="range" min={SHOT_MIN} max={SHOT_MAX} step={SHOT_STEP} value={shots}
              aria-valuetext={`${shots.toLocaleString()} runs`}
              onChange={(e) => setShots(Number(e.target.value))}
            />
          </label>
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-ghost" onClick={() => { setStage('teleport'); teleportOnce() }}>
              <Send size={15} /> Teleport once
            </button>
            <button type="button" className="qrng-btn-primary" onClick={() => { setStage('teleport'); teleportMany() }}>
              <Dices size={16} /> Teleport {shots.toLocaleString()}×
            </button>
            <button
              type="button" className="qrng-btn-ghost qrng-btn-icon"
              onClick={clearRuns} disabled={!last && !batch}
              aria-label="Clear results" title="Clear results"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>
      </div>

      {coach && (
        <div className="qrng-coach">
          <span className="qrng-coach-icon"><Compass size={15} /></span>
          <p className="qrng-coach-text">
            <span className="qrng-coach-label">Next step</span>
            {coach.text}
          </p>
          <div className="qrng-coach-actions">
            {coach.cta && (
              <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)}>
                <Wand2 size={13} /> {coach.cta.label}
              </button>
            )}
            {coach.jump && coach.jump !== stage && (
              <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => setStage(coach.jump)}>
                Open {STAGES.find((s) => s.id === coach.jump).label} <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Modules ── */}
      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Lab modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button
              key={st.id}
              type="button"
              role="tab"
              aria-selected={stage === st.id}
              tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => setStage(st.id)}
            >
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'state' && <span className="qrng-rail-note">θ {fmtDeg(theta)}, φ {fmtDeg(phi)}</span>}
              {st.id === 'teleport' && batch && <span className="qrng-rail-note">{pct(matchRate)}</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'state' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The state to send</span>
                <span className="qrng-stage-note">
                  q0 starts in |0⟩. The gate RY(θ) tips it towards |1⟩. Then RZ(φ) turns it around
                  the z axis. Together the two gates can make any state of one qubit.
                </span>
              </header>

              <div className="oracle-presets">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`oracle-preset${Math.abs(theta - p.theta) < 1e-6 && phi === p.phi ? ' is-on' : ''}`}
                    onClick={() => setState(p.theta, p.phi)}
                  >
                    {p.label}
                  </button>
                ))}
                <button type="button" className="oracle-preset" onClick={randomState}>
                  <Shuffle size={12} /> Random
                </button>
              </div>

              <div className="tele-angles">
                <label className="qrng-shots">
                  <span>
                    <SlidersHorizontal size={13} /> θ, the RY angle: <strong>{fmtDeg(theta)}</strong>
                    <span className="qrng-shots-sub"> 0° is |0⟩, 180° is |1⟩</span>
                  </span>
                  <input
                    type="range" min="0" max="180" step="1" value={theta}
                    aria-valuetext={`theta ${theta} degrees`}
                    onChange={(e) => setState(Number(e.target.value), phi)}
                  />
                </label>
                <label className="qrng-shots">
                  <span>
                    <SlidersHorizontal size={13} /> φ, the RZ angle: <strong>{fmtDeg(phi)}</strong>
                    <span className="qrng-shots-sub"> the phase between |0⟩ and |1⟩</span>
                  </span>
                  <input
                    type="range" min="-180" max="180" step="1" value={phi}
                    aria-valuetext={`phi ${phi} degrees`}
                    onChange={(e) => setState(theta, Number(e.target.value))}
                  />
                </label>
              </div>

              <p className="qrng-fault-hint">
                φ does not change the chance of reading 0 or 1, so an ordinary measurement cannot
                see it. It shows in the x and y bars. A teleport that got φ wrong would still get
                those chances right. That is why the check in module 2 undoes the two gates above
                instead of comparing chances.
              </p>
            </section>
          )}

          {stage === 'teleport' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Circuit</span>
                <span className="qrng-stage-note">
                  Bob’s two fixes are the X and Z gates. Click one to switch it on or off. Double
                  lines carry ordinary bits.
                </span>
              </header>

              <TeleportCircuit on={on} onToggle={toggle} last={last} />

              {last ? (
                <div className="bell-state-card">
                  <div className="bell-state-head">
                    <span className="qrng-stream-label">Last run</span>
                    <span className={`bell-state-tag${last.fidelity > 0.999 ? ' is-ent' : ' tele-tag-bad'}`}>
                      Match {last.fidelity.toFixed(3)}
                    </span>
                  </div>
                  <p className="tele-run-line">
                    Alice read <strong>m0 = {last.m0}</strong> and <strong>m1 = {last.m1}</strong>, so Bob
                    applied <strong>{correctionName(last.m0, last.m1, on)}</strong>.
                  </p>
                  <div className="tele-bloch-grid">
                    <BlochBars title="Alice’s original" vec={alice} note="Now gone: q0 reads a plain 0 or 1." />
                    <BlochBars title="Bob before the bits" vec={blochVector(last.raw)} note={last.key === '00' ? 'Already the right state. Nothing to fix.' : 'The right state, but with an X or Z flip still on it.'} />
                    <BlochBars title="Bob after the fix" vec={blochVector(last.corrected)} />
                  </div>
                  <p className="qrng-fault-hint">
                    The match score (called fidelity) says how close Bob’s qubit is to Alice’s
                    original. 1 means identical. After her measurement Alice holds only the bits{' '}
                    {last.m0} and {last.m1}. The state now exists on q2 alone, so no copy was made.
                  </p>
                </div>
              ) : (
                <p className="qrng-empty">Press <strong>Teleport once</strong> to follow one run through the circuit.</p>
              )}

              {batch && (
                // True with or without the corrections, so it never turns red.
                <div className="qrng-attack-verdict is-safe">
                  <ShieldCheck size={15} />
                  <span>
                    <strong>Nothing arrived before the bits.</strong> Had Bob measured his qubit before
                    Alice’s bits reached him, he would have read 0 in {pct(batch.rawZeros / batch.total)} of
                    runs. That is a fair coin for every state you pick. So Bob learns nothing until
                    the bits arrive, and no message travels faster than they do.
                  </span>
                </div>
              )}

              <p className="qrng-alpha-note">
                The check is the same as code step 4. Undo the two starting gates on q2 with
                RZ(−φ) then RY(−θ), and measure. If Bob holds the exact state, q2 reads 0 every
                time. The closer his state, the more often it reads 0.
              </p>
            </section>
          )}

          <footer className="qrng-module-nav">
            <button
              type="button" className="qrng-btn-ghost qrng-btn-sm"
              onClick={() => stageIdx > 0 && setStage(STAGES[stageIdx - 1].id)}
              disabled={stageIdx === 0}
            >
              <ArrowLeft size={13} /> {stageIdx > 0 ? STAGES[stageIdx - 1].label : 'Back'}
            </button>
            <span className="qrng-module-count">{stageIdx + 1} / {STAGES.length}</span>
            <button
              type="button" className="qrng-btn-ghost qrng-btn-sm"
              onClick={() => stageIdx < STAGES.length - 1 && setStage(STAGES[stageIdx + 1].id)}
              disabled={stageIdx === STAGES.length - 1}
            >
              {stageIdx < STAGES.length - 1 ? STAGES[stageIdx + 1].label : 'Next'} <ArrowRight size={13} />
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}
