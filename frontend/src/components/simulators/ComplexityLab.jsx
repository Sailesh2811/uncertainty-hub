import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  majorityError, chernoffBound, runsFor, randomCircuit, pathSum, statevector, gateLabel, bitLabel,
  porterThomasRun, porterThomasTail,
} from '../../lib/quantum/complexityClasses.js'

/*
 * The complexity lab: three computations behind the chapter's claims.
 *
 *  - Amplification: error p per run, k runs, the exact majority-vote error,
 *    Hoeffding's bound and the runs needed for 1% and for one in a million.
 *  - Path sum: a seeded random circuit (n ≤ 4, depth ≤ 6) of H, T, X, Z and
 *    CNOT; the amplitude ⟨y|U|0⟩ summed over paths, checked against a
 *    statevector, with the paths counted and the memory each method holds.
 *  - Porter-Thomas: every output probability of a seeded random circuit from
 *    lib/research/rcsXeb.js against the exponential law.
 *
 * Every number comes from lib/quantum/complexityClasses.js.
 */

const MODES = [
  { id: 'amplify', label: 'Amplification' },
  { id: 'paths', label: 'Path sum' },
  { id: 'porter', label: 'Porter-Thomas' },
]
const PT_NS = [4, 6, 8, 10, 12]

function pill(on) {
  return {
    padding: '6px 12px',
    minHeight: 36,
    borderRadius: 4,
    border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
    background: on ? 'var(--accent)' : 'var(--surface-soft)',
    color: on ? 'var(--on-accent)' : 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
    fontSize: 13,
    cursor: 'pointer',
  }
}

const Fact = ({ label, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const sgn = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`
const prob = (e) => (e >= 1e-3 ? e.toFixed(4) : e.toExponential(2).replace('-', '−'))
const cplx = (re, im) => `${sgn(re)} ${im < -5e-4 ? '−' : '+'} ${Math.abs(im).toFixed(3)}i`

function Dial({ label, value, min, max, step, onChange, aria, shown }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 120 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={shown ?? String(value)} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 48, textAlign: 'right' }}>{shown ?? value}</span>
    </label>
  )
}

function Amplify() {
  const [p, setP] = useState(0.3)
  const [k, setK] = useState(1)
  const e = majorityError(p, k)
  const pLabel = Math.abs(p - 1 / 3) < 1e-9 ? '1/3' : p.toFixed(2)
  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="Error per run p" value={p} min={0.05} max={0.49} step={0.01} onChange={setP} aria="Error per run p" shown={pLabel} />
        <Dial label="Runs k" value={k} min={1} max={201} step={2} onChange={setK} aria="Number of runs k" />
        <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setP(1 / 3)}>Set p = 1/3</button>
      </div>
      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Error per run">{prob(p)}</Fact>
          <Fact label="Majority error">{prob(e)}</Fact>
          <Fact label="Hoeffding bound">{prob(Math.min(1, chernoffBound(p, k)))}</Fact>
          <Fact label="Runs for 1%">{runsFor(p, 0.01)}</Fact>
          <Fact label="Runs for one in a million">{runsFor(p, 1e-6)}</Fact>
        </dl>
        <SettledReadout text={`p ${pLabel}, ${k} runs: majority wrong with probability ${prob(e)}.`} />
      </div>
    </>
  )
}

function Paths() {
  const [n, setN] = useState(3)
  const [depth, setDepth] = useState(3)
  const [seed, setSeed] = useState(1)
  const [y, setY] = useState(0)
  const dim = 2 ** n
  const yy = Math.min(y, dim - 1)
  const circuit = useMemo(() => randomCircuit(n, depth, seed), [n, depth, seed])
  const r = useMemo(() => pathSum(circuit, 0, yy), [circuit, yy])
  const sv = useMemo(() => statevector(circuit, n, 0), [circuit, n])
  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="Qubits n" value={n} min={1} max={4} step={1} onChange={setN} aria="Qubits n" />
        <Dial label="Depth" value={depth} min={1} max={6} step={1} onChange={setDepth} aria="Circuit depth" />
        <Dial label="Seed" value={seed} min={1} max={20} step={1} onChange={setSeed} aria="Circuit seed" />
        <Dial label="Output y" value={yy} min={0} max={dim - 1} step={1} onChange={setY} aria="Output y" shown={`|${bitLabel(yy, n)}⟩`} />
        <p className="font-mono" style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)' }} aria-label="Gate list">
          {circuit.map(gateLabel).join(', ')}
        </p>
      </div>
      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Gates">{circuit.length}</Fact>
          <Fact label="Hadamards h">{r.h}</Fact>
          <Fact label="Paths 2^h">{r.paths}</Fact>
          <Fact label="Paths ending on y">{r.tooMany ? 'not run' : r.ending}</Fact>
          <Fact label="Amplitude by path sum">{r.tooMany ? 'not run' : cplx(r.re, r.im)}</Fact>
          <Fact label="Amplitude by statevector">{cplx(sv.re[yy], sv.im[yy])}</Fact>
          <Fact label="Path sum holds">{r.tooMany ? 'not run' : `${r.stack} levels`}</Fact>
          <Fact label="Statevector holds">{`${dim} amplitudes`}</Fact>
        </dl>
        <SettledReadout text={`${n} qubits, depth ${depth}, seed ${seed}: ${r.h} Hadamards, ${r.paths} paths, amplitude ${r.tooMany ? 'not computed' : cplx(r.re, r.im)}.`} />
      </div>
    </>
  )
}

function Porter() {
  const [n, setN] = useState(10)
  const [depth, setDepth] = useState(8)
  const r = useMemo(() => porterThomasRun(n, depth, 1), [n, depth])
  const { centers, observed, theory, width } = r.hist
  const W = 300
  const H = 120
  const sx = (v) => 10 + ((W - 20) * v) / 6
  const sy = (d) => H - 14 - ((H - 24) * Math.min(d, 1.1)) / 1.1
  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Qubits" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Qubits</span>
          {PT_NS.map((v) => (
            <button key={v} type="button" aria-pressed={n === v} onClick={() => setN(v)} style={pill(n === v)}>n = {v}</button>
          ))}
        </div>
        <Dial label="Depth" value={depth} min={1} max={20} step={1} onChange={setDepth} aria="Random circuit depth" />
      </div>
      <div className="soft-panel p-4 md:p-5">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ width: '100%', maxWidth: '22rem', display: 'block', margin: '0 auto 12px' }}
          aria-label={`Histogram of 2 to the n times p against e to the minus y, for ${n} qubits at depth ${depth}.`}>
          <line x1={10} y1={H - 14} x2={W - 10} y2={H - 14} stroke="var(--border)" />
          {Array.from(centers, (c, i) => (
            <rect key={i} x={sx(c - width / 2) + 0.5} y={sy(observed[i])} width={Math.max(0, sx(width) - sx(0) - 1)} height={H - 14 - sy(observed[i])} fill="var(--accent)" opacity="0.7" />
          ))}
          <polyline fill="none" stroke="var(--text-primary)" strokeDasharray="4 3" strokeWidth="1.5"
            points={Array.from(centers, (c, i) => `${sx(c)},${sy(theory[i])}`).join(' ')} />
          {[0, 2, 4, 6].map((t) => <text key={t} x={sx(t)} y={H - 2} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
        </svg>
        <dl style={facts}>
          <Fact label="Fraction 2^n p > 1">{r.above1.toFixed(3)}</Fact>
          <Fact label="Law e^(−1)">{porterThomasTail(1).toFixed(3)}</Fact>
          <Fact label="Fraction 2^n p > 2">{r.above2.toFixed(3)}</Fact>
          <Fact label="Law e^(−2)">{porterThomasTail(2).toFixed(3)}</Fact>
          <Fact label="Second moment 2^n Σp²">{r.Z.toFixed(3)}</Fact>
          <Fact label="Outputs">{2 ** n}</Fact>
        </dl>
        <SettledReadout text={`${n} qubits, depth ${depth}: ${r.above1.toFixed(3)} of outputs above 1, ${r.above2.toFixed(3)} above 2, second moment ${r.Z.toFixed(3)}.`} />
      </div>
    </>
  )
}

export default function ComplexityLab({ lesson }) {
  const [mode, setMode] = useState('amplify')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the number before you read it." />
      <div role="group" aria-label="Lab mode" style={row}>
        {MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)} style={pill(mode === m.id)}>{m.label}</button>
        ))}
      </div>
      {mode === 'amplify' && <Amplify />}
      {mode === 'paths' && <Paths />}
      {mode === 'porter' && <Porter />}
    </div>
  )
}
