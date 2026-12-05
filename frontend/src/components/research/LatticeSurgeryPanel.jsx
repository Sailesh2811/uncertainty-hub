import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Compass, Cpu, Dice5, GitMerge, Calculator, Rows3, Target, Wand2 } from 'lucide-react'
import { logicalCNOTfromState, branchTable, idealCNOT, fidelity, randomState } from '../../lib/research/latticeSurgery.js'
import { surgeryCost, distanceFor, WILLOW_EPS3, patchQubits } from '../../lib/research/surfaceCode.js'
import { railKeyDown } from '../projects/labRail.js'

// Lattice-surgery bench. Two questions, one module each:
//   Protocol / Branches: is the merge-and-split sequence really a CNOT? It is
//     simulated exactly at the logical level (one qubit per patch), and the
//     check is the fidelity with the ideal output, which sees relative phase,
//     not the probabilities, which do not.
//   Cost: what does a logical CNOT cost on a device with a given suppression
//     factor Lambda? A stated heuristic, in lib/research/surfaceCode.js.

const H = Math.SQRT1_2
const INPUTS = [
  { id: '00', label: '|00⟩', re: [1, 0, 0, 0] },
  { id: '01', label: '|01⟩', re: [0, 0, 1, 0] },
  { id: '10', label: '|10⟩', re: [0, 1, 0, 0] },
  { id: '11', label: '|11⟩', re: [0, 0, 0, 1] },
  { id: '+0', label: '|+⟩|0⟩', re: [H, H, 0, 0] },
  { id: '+-', label: '|+⟩|−⟩', re: [0.5, 0.5, -0.5, -0.5] },
  { id: 'rand', label: 'Random state', re: null },
]
// Basis order k = c | (t << 1), labelled |control target>.
const KET = ['|00⟩', '|10⟩', '|01⟩', '|11⟩']

const DEVICES = [
  { id: 'g23', label: 'Google 2023', eps3: 0.03028, lambda: 1.04, note: 'd = 3: 3.03% per cycle, Λ 1.04 (arXiv 2207.06431)' },
  { id: 'g24', label: 'Google 2024', eps3: WILLOW_EPS3, lambda: 2.14, note: 'd = 7: 0.143% per cycle, Λ 2.14 (arXiv 2408.13687)' },
  { id: 'l4', label: 'Λ = 4', eps3: 0.003, lambda: 4, note: 'hypothetical: 0.3% at d = 3' },
  { id: 'l10', label: 'Λ = 10', eps3: 0.001, lambda: 10, note: 'hypothetical: 0.1% at d = 3' },
]
const CNOT_COUNTS = [1e3, 1e6, 1e9, 1e12]
const TARGET = 0.01
const D_MAX = 99

const STAGES = [
  { id: 'protocol', label: 'Protocol' },
  { id: 'branches', label: 'Branches' },
  { id: 'cost', label: 'Cost' },
]

const pct = (x, digits = 1) => `${(x * 100).toFixed(digits)}%`
const sci = (x) => (x === 0 ? '0' : x < 1e-3 ? x.toExponential(1) : pct(x, x < 0.01 ? 2 : 1))
const amp = (re, im) => {
  const r = Math.abs(re) < 5e-4 ? 0 : re
  const i = Math.abs(im) < 5e-4 ? 0 : im
  if (!r && !i) return '0'
  if (!i) return `${r < 0 ? '−' : '+'}${Math.abs(r).toFixed(2)}`
  if (!r) return `${i < 0 ? '−' : '+'}${Math.abs(i).toFixed(2)}i`
  return `${r < 0 ? '−' : '+'}${Math.abs(r).toFixed(2)}${i < 0 ? '−' : '+'}${Math.abs(i).toFixed(2)}i`
}
// Remove the global phase that makes the output's overlap with the ideal
// state complex, so equal states print equal and a relative sign shows.
function alignPhase(ref, out) {
  let r = 0, i = 0
  for (let k = 0; k < 4; k++) {
    r += ref.re[k] * out.re[k] + ref.im[k] * out.im[k]
    i += ref.re[k] * out.im[k] - ref.im[k] * out.re[k]
  }
  const n = Math.hypot(r, i)
  if (n < 1e-9) return out
  const c = r / n, sn = -i / n // multiply by e^{-i arg}
  return {
    re: Array.from(out.re, (x, k) => x * c - out.im[k] * sn),
    im: Array.from(out.im, (y, k) => out.re[k] * sn + y * c),
  }
}

const big = (n) => (n >= 1e9 ? `10^${Math.round(Math.log10(n))}` : n.toLocaleString())
const duration = (s) => (s < 1 ? `${(s * 1000).toFixed(0)} ms` : s < 3600 ? `${s.toFixed(0)} s` : s < 86400 * 2 ? `${(s / 3600).toFixed(1)} h` : s < 86400 * 365 * 2 ? `${(s / 86400).toFixed(0)} days` : `${(s / 86400 / 365).toFixed(0)} years`)

// The protocol as a circuit: control, ancilla, target; two merges drawn as
// joint-parity measurements, the ancilla readout, and the two corrections,
// dashed when switched off.
function SurgeryCircuit({ result, correct }) {
  const W = 470, Hh = 150
  const yC = 34, yA = 76, yT = 118
  const m = result ? [result.m1, result.m2, result.m3] : null
  const tag = (i) => (m ? ` = ${m[i]}` : '')
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Lattice surgery circuit">
      <svg viewBox={`0 0 ${W} ${Hh}`} className="ftq-circuit" role="img" aria-label="Lattice surgery CNOT circuit">
        {[['control', yC], ['ancilla', yA], ['target', yT]].map(([name, y]) => (
          <g key={name}>
            <text className="jss-axis" x={4} y={y + 3}>{name}</text>
            <line className="ftq-wire" x1={56} x2={name === 'ancilla' ? 330 : W - 8} y1={y} y2={y} />
          </g>
        ))}
        <rect className="ftq-gate" x={64} y={yA - 11} width={26} height={22} />
        <text className="ftq-gate-label" x={77} y={yA + 4} textAnchor="middle">|+⟩</text>

        <rect className="ftq-gate is-merge" x={110} y={yC - 13} width={58} height={yA - yC + 26} />
        <text className="ftq-gate-label" x={139} y={(yC + yA) / 2 - 2} textAnchor="middle">Z⊗Z</text>
        <text className="ftq-gate-sub" x={139} y={(yC + yA) / 2 + 12} textAnchor="middle">m₁{tag(0)}</text>

        <rect className="ftq-gate is-merge" x={190} y={yA - 13} width={58} height={yT - yA + 26} />
        <text className="ftq-gate-label" x={219} y={(yA + yT) / 2 - 2} textAnchor="middle">X⊗X</text>
        <text className="ftq-gate-sub" x={219} y={(yA + yT) / 2 + 12} textAnchor="middle">m₂{tag(1)}</text>

        <rect className="ftq-gate" x={270} y={yA - 13} width={40} height={26} />
        <text className="ftq-gate-label" x={290} y={yA + 4} textAnchor="middle">Z</text>
        <text className="ftq-gate-sub" x={290} y={yA + 26} textAnchor="middle">m₃{tag(2)}</text>
        <line className="ftq-classical" x1={310} x2={330} y1={yA - 2} y2={yA - 2} />
        <line className="ftq-classical" x1={310} x2={330} y1={yA + 2} y2={yA + 2} />

        <g className={correct ? '' : 'is-off'}>
          <rect className="ftq-gate is-fix" x={350} y={yC - 12} width={50} height={24} />
          <text className="ftq-gate-label" x={375} y={yC + 4} textAnchor="middle">Z<tspan className="ftq-sup" dy="-5">m₂</tspan></text>
          <rect className="ftq-gate is-fix" x={350} y={yT - 12} width={86} height={24} />
          <text className="ftq-gate-label" x={393} y={yT + 4} textAnchor="middle">X<tspan className="ftq-sup" dy="-5">m₁⊕m₃</tspan></text>
        </g>
      </svg>
    </div>
  )
}

function FailureChart({ eps3, lambda, cnots, d }) {
  const W = 380, Hh = 190, padL = 40, padR = 10, padT = 10, padB = 30
  const ds = []
  for (let k = 3; k <= 51; k += 2) ds.push(k)
  const vals = ds.map((k) => surgeryCost({ d: k, eps3, lambda, cnots }).total)
  const dec = -12
  const xOf = (k) => padL + ((k - 3) / 48) * (W - padL - padR)
  const yOf = (v) => padT + (1 - (Math.log10(Math.max(v, 10 ** dec)) - dec) / -dec) * (Hh - padT - padB)
  const path = ds.map((k, i) => `${i ? 'L' : 'M'}${xOf(k).toFixed(1)},${yOf(vals[i]).toFixed(1)}`).join(' ')
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Failure against distance chart">
      <svg viewBox={`0 0 ${W} ${Hh}`} className="ftq-chart" role="img" aria-label="Chance the algorithm fails against code distance">
        {[0, -3, -6, -9, -12].map((k) => (
          <g key={k}>
            <line className="jss-grid" x1={padL} x2={W - padR} y1={yOf(10 ** k)} y2={yOf(10 ** k)} />
            <text className="jss-axis" x={padL - 4} y={yOf(10 ** k) + 3} textAnchor="end">{k ? `1e${k}` : '1'}</text>
          </g>
        ))}
        <line className="ftq-expected" x1={padL} x2={W - padR} y1={yOf(TARGET)} y2={yOf(TARGET)} />
        <text className="jss-axis" x={W - padR} y={yOf(TARGET) - 4} textAnchor="end">1% target</text>
        <path className="ftq-line" d={path} />
        {d <= 51 && <circle className="ftq-mark" cx={xOf(d)} cy={yOf(surgeryCost({ d, eps3, lambda, cnots }).total)} r="4" />}
        <line className="jss-axis-line" x1={padL} x2={W - padR} y1={Hh - padB} y2={Hh - padB} />
        {[3, 11, 19, 27, 35, 43, 51].map((k) => <text key={k} className="jss-axis" x={xOf(k)} y={Hh - padB + 13} textAnchor="middle">{k}</text>)}
        <text className="jss-axis" x={(padL + W - padR) / 2} y={Hh - 3} textAnchor="middle">code distance d</text>
      </svg>
    </div>
  )
}

export default function LatticeSurgeryPanel({ rng = Math.random }) {
  const [stage, setStage] = useState('protocol')
  const [inputId, setInputId] = useState('+0')
  const [randomIn, setRandomIn] = useState(() => randomState(rng))
  const [correct, setCorrect] = useState(true)
  const [result, setResult] = useState(null)
  const [triedOff, setTriedOff] = useState(false)
  const [seenBranches, setSeenBranches] = useState(false)
  const [device, setDevice] = useState('g24')
  const [cnots, setCnots] = useState(1e6)
  const [d, setD] = useState(25)
  const [seenCost, setSeenCost] = useState(false)

  const input = INPUTS.find((i) => i.id === inputId)
  const vec = input.re ? { re: input.re, im: [0, 0, 0, 0] } : randomIn
  const ideal = idealCNOT(vec.re, vec.im)
  const branches = branchTable(vec.re, vec.im)
  const dev = DEVICES.find((x) => x.id === device)
  const cost = surgeryCost({ d, eps3: dev.eps3, lambda: dev.lambda, cnots })
  const need = distanceFor({ eps3: dev.eps3, lambda: dev.lambda, cnots, target: TARGET, dMax: D_MAX })
  const rawOk = branches.filter((b) => b.prob > 0 && b.fRaw > 1 - 1e-9).length
  const live = branches.filter((b) => b.prob > 0).length

  function open(id) {
    setStage(id)
    if (id === 'branches') setSeenBranches(true)
    if (id === 'cost') setSeenCost(true)
  }
  function chooseInput(id) { setInputId(id); setResult(null) }
  function setCorrection(on) { setCorrect(on); setResult(null); if (!on) setTriedOff(true) }
  function runShot(on = correct, v = vec) {
    const r = logicalCNOTfromState(v.re, v.im, { correct: on, rng })
    const ref = idealCNOT(v.re, v.im)
    setResult({ ...r, shown: alignPhase(ref, r.out), F: fidelity(ref, r.out), correct: on })
  }

  const coach = (() => {
    if (!result && !triedOff) {
      return {
        text: 'Run the protocol on |+⟩|0⟩. A CNOT turns that into the Bell pair (|00⟩ + |11⟩)/√2, so the output should be half |00⟩ and half |11⟩, with a plus sign between them.',
        cta: inputId === '+0' && correct ? { label: 'Run a shot', do: 'run' } : { label: 'Run a shot on |+⟩|0⟩', do: 'runPlus' },
      }
    }
    if (!triedOff) {
      return {
        text: `Fidelity ${result.F.toFixed(3)} on outcomes ${result.m1}${result.m2}${result.m3}. The three outcomes are random each run, yet the corrected output never changes. What if the corrections are skipped?`,
        cta: { label: 'Switch corrections off and run', do: 'off' },
      }
    }
    if (!seenBranches) {
      return {
        text: `Without corrections only ${rawOk} of the ${live} possible outcome branches give the right state for this input.${inputId === '+0' ? ' On |+⟩|0⟩ some wrong ones even have exactly the right probabilities, (|00⟩ − |11⟩)/√2: only the fidelity, which sees the sign, catches them.' : ''} Which branches fail, and why?`,
        jump: 'branches',
      }
    }
    if (!seenCost) {
      return {
        text: 'At the logical level the protocol is exact. On a device each merge takes d rounds of stabiliser measurement, and every round can fail. What does one logical CNOT cost?',
        jump: 'cost',
      }
    }
    return {
      text: need
        ? `On ${dev.label} numbers, ${big(cnots)} CNOTs at 1% total failure need d = ${need.d}: ${need.qubits.toLocaleString()} physical qubits for three patches. Raise Λ and see how fast that falls. The threshold bench measures the same factor, under code-capacity noise.`
        : `On ${dev.label} numbers no distance up to ${D_MAX} gets ${big(cnots)} CNOTs under 1% failure: the device is barely below threshold. Try a larger Λ.`,
      cta: device !== 'l10' ? { label: 'Try Λ = 10', do: 'l10' } : null,
    }
  })()

  function runCoach(cta) {
    if (cta.do === 'run') { setStage('protocol'); runShot() }
    else if (cta.do === 'runPlus') { setStage('protocol'); setInputId('+0'); setCorrect(true); runShot(true, { re: INPUTS[4].re, im: [0, 0, 0, 0] }) }
    else if (cta.do === 'off') { setStage('protocol'); setCorrect(false); setTriedOff(true); runShot(false) }
    else if (cta.do === 'l10') setDevice('l10')
  }

  const inCost = stage === 'cost'
  const stageDone = { protocol: triedOff, branches: seenBranches, cost: seenCost }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)
  const probs = result ? KET.map((_, k) => result.out.re[k] ** 2 + result.out.im[k] ** 2) : null

  return (
    <div className="qrng-lab ftq-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><GitMerge size={14} /> A CNOT by lattice surgery</span>
          <span className="qrng-lamps">
            {inCost
              ? <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {dev.label}, d = {d}</span>
              : <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> Input {input.label}</span>}
            {!inCost && <span className={`qrng-lamp is-${correct ? 'ok' : 'warn'}`} role="status"><span className="qrng-lamp-dot" /> {correct ? 'Corrections on' : 'Corrections off'}</span>}
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Question:</strong> how do you run a CNOT between two protected qubits without
            ever touching one directly, and what does it cost?
          </span>
        </p>

        <div className="qrng-screen">
          {inCost ? (
            <div className="qrng-readout">
              <span className="qrng-screen-label">Chance the algorithm fails</span>
              <span className="qrng-readout-value">{sci(cost.total)}</span>
              <span className="qrng-readout-meta">
                <span className="mc-meta-line">{big(cnots)} CNOTs at d = {d}</span>
                <span className="mc-meta-line">per CNOT {sci(cost.perCnot)}, per round {sci(cost.eps)}</span>
                <span className="mc-meta-line">{cost.qubits.toLocaleString()} physical qubits, {duration(cost.seconds)} at 1.1 µs a round</span>
                <span className="mc-meta-line">{need ? `1% needs d = ${need.d} (${need.qubits.toLocaleString()} qubits)` : `1% not reachable by d = ${D_MAX}`}</span>
              </span>
            </div>
          ) : (
            <div className="qrng-readout">
              <span className="qrng-screen-label">Match to an ideal CNOT (fidelity)</span>
              <span className="qrng-readout-value">{result ? result.F.toFixed(3) : '·'}</span>
              <span className="qrng-readout-meta">
                {result
                  ? <span className="mc-meta-line">outcomes m₁m₂m₃ = {result.m1}{result.m2}{result.m3}, branch probability {result.prob.toFixed(3)}</span>
                  : <span className="mc-meta-line">run a shot</span>}
                {result && !result.correct && <span className="mc-meta-line">corrections were off</span>}
                <span className="mc-meta-line">exact logical-level simulation, no noise</span>
              </span>
            </div>
          )}
          <div className="ftq-display">
            {inCost ? (
              <>
                <span className="qrng-screen-label">Chance the algorithm fails at each code distance (powers of ten)</span>
                <FailureChart eps3={dev.eps3} lambda={dev.lambda} cnots={cnots} d={d} />
                <span className="qrng-screen-hint ftq-model-line">Model: per-round logical error ε₃/Λ^((d−3)/2); a CNOT exposes 3 patches for 2d rounds; rounds fail independently. Optimistic, see the note in Cost.</span>
              </>
            ) : (
              <>
                <span className="qrng-screen-label">Merge, merge, measure, correct{result ? '; output up to a global phase' : ''}</span>
                <SurgeryCircuit result={result} correct={correct} />
                {result && (
                  <div className="ftq-amps">
                    {KET.map((ket, k) => (
                      <div key={ket} className="ftq-amp-row">
                        <span className="ftq-amp-ket">{ket}</span>
                        <span className="ftq-amp-track"><span style={{ transform: `scaleX(${probs[k]})` }} /></span>
                        <span className="ftq-amp-val">{amp(result.shown.re[k], result.shown.im[k])}</span>
                        <span className="ftq-amp-ideal">ideal {amp(ideal.re[k], ideal.im[k])}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {!inCost && (
          <div className="qrng-transport">
            <span className="ftq-transport-note">Each shot draws new merge outcomes.</span>
            <div className="qrng-control-btns">
              <button type="button" className="qrng-btn-primary" onClick={() => runShot()}><Cpu size={15} /> Run a shot</button>
            </div>
          </div>
        )}
      </div>

      <div className="qrng-coach">
        <span className="qrng-coach-icon"><Compass size={15} /></span>
        <p className="qrng-coach-text">
          <span className="qrng-coach-label">Worth asking</span>
          {coach.text}
        </p>
        <div className="qrng-coach-actions">
          {coach.cta && (
            <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)}>
              <Wand2 size={13} /> {coach.cta.label}
            </button>
          )}
          {coach.jump && coach.jump !== stage && (
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => open(coach.jump)}>
              Open {STAGES.find((s) => s.id === coach.jump).label} <ArrowRight size={13} />
            </button>
          )}
        </div>
      </div>

      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Lattice surgery modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button key={st.id} type="button" role="tab" aria-selected={stage === st.id} tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => open(st.id)}>
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES[stageIdx]?.label}>
          {stage === 'protocol' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Cpu size={13} /> Logical input |control target⟩</span>
                <span className="qrng-stage-note">Each patch is one protected (logical) qubit here.</span>
              </header>
              <div className="bell-gate-row">
                {INPUTS.map((i) => (
                  <button key={i.id} type="button" className={`qaoa-pill${inputId === i.id ? ' is-on' : ''}`} onClick={() => chooseInput(i.id)} aria-pressed={inputId === i.id}>{i.label}</button>
                ))}
                {inputId === 'rand' && (
                  <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => { setRandomIn(randomState(rng)); setResult(null) }}><Dice5 size={13} /> New random state</button>
                )}
              </div>
              <label className="ftq-check">
                <input type="checkbox" checked={correct} onChange={(e) => setCorrection(e.target.checked)} />
                <span>Apply the byproduct corrections Z<sup>m₂</sup> on the control and X<sup>m₁⊕m₃</sup> on the target</span>
              </label>
              <p className="qrng-fault-hint">
                Merging two patches along a rough boundary measures Z⊗Z of the two logical qubits; along a smooth
                boundary, X⊗X. Either tells you whether the two agree, never what either one is, so the
                logical information survives. On hardware each merge is d rounds of stabiliser measurement,
                so that a single faulty round cannot flip the parity unseen. The corrections are Pauli
                operators known from the outcomes, and in practice are tracked in software rather than applied.
              </p>
            </section>
          )}

          {stage === 'branches' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Rows3 size={13} /> Every set of measurement results for {input.label}</span>
                <span className="qrng-stage-note">How well the output matches an ideal CNOT, with and without the corrections.</span>
              </header>
              <div className="jss-scroll" tabIndex={0} role="region" aria-label="Measurement outcomes table">
                <table className="mc-sweep">
                  <thead><tr><th>results m₁ m₂ m₃</th><th>chance</th><th>fidelity, corrected</th><th>fidelity, uncorrected</th></tr></thead>
                  <tbody>
                    {branches.map((b) => (
                      <tr key={b.m.join('')}>
                        <td>{b.m.join(' ')}</td>
                        <td>{b.prob.toFixed(3)}</td>
                        <td>{b.prob ? b.fCorrected.toFixed(3) : '·'}</td>
                        <td>{b.prob ? b.fRaw.toFixed(3) : '·'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="qrng-fault-hint">
                Each live branch is equally likely whatever the input: the outcomes carry no information about
                the logical state, which is why measuring them is safe. With the corrections every branch has
                fidelity 1, phases included. Without them, {rawOk} of {live} do. Try the random state:
                the same holds for any input, which is what makes this a gate rather than a trick on four kets.
              </p>
            </section>
          )}

          {stage === 'cost' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Calculator size={13} /> Device</span>
                <span className="qrng-stage-note">{dev.note}</span>
              </header>
              <div className="bell-gate-row">
                {DEVICES.map((x) => (
                  <button key={x.id} type="button" className={`qaoa-pill${device === x.id ? ' is-on' : ''}`} onClick={() => setDevice(x.id)} aria-pressed={device === x.id}>{x.label}</button>
                ))}
              </div>
              <div className="ftq-sweep-grid">
                <div className="ftq-field">
                  <span className="ftq-field-label">Number of CNOTs in the algorithm</span>
                  <div className="bell-gate-row" role="group" aria-label="CNOTs in the algorithm">
                    {CNOT_COUNTS.map((n) => (
                      <button key={n} type="button" className={`qaoa-pill${cnots === n ? ' is-on' : ''}`} onClick={() => setCnots(n)} aria-pressed={cnots === n}>{big(n)}</button>
                    ))}
                  </div>
                </div>
                <label className="ftq-field">
                  <span className="ftq-field-label">Code distance d = {d} ({patchQubits(d).toLocaleString()} qubits a patch)</span>
                  <input type="range" min="3" max="51" step="2" value={d} onChange={(e) => setD(Number(e.target.value))} aria-valuetext={`distance ${d}, ${patchQubits(d).toLocaleString()} qubits a patch`} />
                </label>
              </div>
              <table className="lab-facts">
                <tbody>
                  <tr><th>Logical error per round at d = {d}</th><td>{sci(cost.eps)}</td></tr>
                  <tr><th>Rounds of checks per CNOT, over all patches</th><td>{cost.patchRounds} (3 patches × 2 merges × {d} rounds)</td></tr>
                  <tr><th>Smallest d for 1% total failure</th><td>{need ? `${need.d}, ${need.qubits.toLocaleString()} qubits, ${duration(need.seconds)}` : `none up to ${D_MAX}`}</td></tr>
                </tbody>
              </table>
              <p className="qrng-alpha-note">
                A heuristic, and an optimistic one. It extrapolates one measured Λ to every distance, and
                Google&apos;s 2024 device already shows rare correlated error bursts, about once an hour,
                that no distance suppresses. It counts only the three patches, not the merged strip or the
                routing space between them, and ignores decoder delay. A full resource estimate also needs
                the magic states for non-Clifford gates, which this does not count.
              </p>
            </section>
          )}

          <footer className="qrng-module-nav">
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx > 0 && open(STAGES[stageIdx - 1].id)} disabled={stageIdx === 0}>
              <ArrowLeft size={13} /> {stageIdx > 0 ? STAGES[stageIdx - 1].label : 'Back'}
            </button>
            <span className="qrng-module-count">{stageIdx + 1} / {STAGES.length}</span>
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx < STAGES.length - 1 && open(STAGES[stageIdx + 1].id)} disabled={stageIdx === STAGES.length - 1}>
              {stageIdx < STAGES.length - 1 ? STAGES[stageIdx + 1].label : 'Next'} <ArrowRight size={13} />
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}
