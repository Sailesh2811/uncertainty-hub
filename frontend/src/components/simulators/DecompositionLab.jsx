import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import DecCircuit from '../chapters/figures/DecCircuit.jsx'
import {
  ONE_QUBIT_PRESETS, CONSTRUCTIONS, rotation, axisOf, rad, zyz, nativeSequence, rzSxForm, sequenceMatrix,
  globalPhase, pulseCount, ionForm, fmtDeg, fmtSequence, verifyConstruction, cnotCount, searchHT, rz,
} from '../../lib/quantum/decompose.js'

/*
 * The decomposition lab, three benches on one page.
 *
 *  - One qubit: pick a preset or set a rotation by its angle and axis. The
 *    lab reads the Euler angles off the matrix, writes the gate in IBM's rz,
 *    sx form and in the trapped-ion form, and multiplies each back out to
 *    check it against the gate up to a global phase.
 *  - CNOT circuits: CZ, SWAP, controlled-S, controlled-H and the Toffoli,
 *    built from CNOTs and one-qubit gates, with their counts, the fewest
 *    CNOTs possible for the two-qubit ones, and the check.
 *  - H and T search: every H, T word up to a length, the best approximation
 *    of Rz(θ) at each length.
 *
 * Every number comes from lib/quantum/decompose.js.
 */

const MODES = [
  { id: 'one', label: 'One qubit' },
  { id: 'cnot', label: 'CNOT circuits' },
  { id: 'search', label: 'H and T search' },
]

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
    <dd className="font-mono" style={{ margin: 0, overflowWrap: 'anywhere' }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }

function Dial({ label, value, min, max, step, onChange, aria, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 120 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value}${unit}`} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 48, textAlign: 'right' }}>{value}{unit}</span>
    </label>
  )
}

function OneQubit() {
  const [source, setSource] = useState('H')
  const [ang, setAng] = useState({ theta: 180, polar: 45, azimuth: 0 })
  const U = source === 'axis'
    ? rotation(rad(ang.theta), axisOf(rad(ang.polar), rad(ang.azimuth)))
    : ONE_QUBIT_PRESETS.find((p) => p.id === source).U
  const a = zyz(U)
  const short = nativeSequence(U)
  const five = rzSxForm(U)
  const check = globalPhase(U, sequenceMatrix(short))
  const checkFive = globalPhase(U, sequenceMatrix(five))
  const ion = ionForm(U)
  const ok = check.diff < 1e-9 && checkFive.diff < 1e-9
  const name = source === 'axis' ? 'The rotation' : ONE_QUBIT_PRESETS.find((p) => p.id === source).label

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="One-qubit gate" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 60 }}>Gate</span>
          {ONE_QUBIT_PRESETS.map((p) => (
            <button key={p.id} type="button" aria-pressed={source === p.id} onClick={() => setSource(p.id)} style={pill(source === p.id)}>{p.label}</button>
          ))}
          <button type="button" aria-pressed={source === 'axis'} onClick={() => setSource('axis')} style={pill(source === 'axis')}>Axis and angle</button>
        </div>
        {source === 'axis' && (
          <>
            <Dial label="Angle θ" value={ang.theta} min={0} max={360} step={1} unit="°" aria="Rotation angle"
              onChange={(v) => setAng((p) => ({ ...p, theta: v }))} />
            <Dial label="Axis from z" value={ang.polar} min={0} max={180} step={1} unit="°" aria="Axis polar angle"
              onChange={(v) => setAng((p) => ({ ...p, polar: v }))} />
            <Dial label="Axis from x" value={ang.azimuth} min={0} max={360} step={1} unit="°" aria="Axis azimuth"
              onChange={(v) => setAng((p) => ({ ...p, azimuth: v }))} />
          </>
        )}
      </div>

      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Phase α">{fmtDeg(a.alpha)}</Fact>
          <Fact label="β">{fmtDeg(a.beta)}</Fact>
          <Fact label="γ">{fmtDeg(a.gamma)}</Fact>
          <Fact label="δ">{fmtDeg(a.delta)}</Fact>
          <Fact label="Shortest IBM form">{fmtSequence(short)}</Fact>
          <Fact label="Pulses">{pulseCount(short)}</Fact>
          <Fact label="Global phase of the IBM form">{fmtDeg(check.phi)}</Fact>
          <Fact label="Five-gate form">{fmtSequence(five)}</Fact>
          <Fact label="Trapped-ion form">{Math.abs(ion.theta) < 1e-9 ? `rz(${fmtDeg(ion.z)})` : `R(${fmtDeg(ion.theta)}, ${fmtDeg(ion.phi)}) rz(${fmtDeg(ion.z)})`}</Fact>
          <Fact label="Matches up to phase">{ok ? 'yes' : 'no'}</Fact>
        </dl>
        <SettledReadout text={`${name}: gamma ${fmtDeg(a.gamma)}, IBM form ${fmtSequence(short)}, ${pulseCount(short)} pulses.`} />
      </div>
    </>
  )
}

function CnotCircuits() {
  const [id, setId] = useState('cz')
  const c = CONSTRUCTIONS.find((x) => x.id === id)
  const v = verifyConstruction(c)
  const fewest = c.n === 2 ? cnotCount(c.target) : null

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Target gate" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 60 }}>Target</span>
          {CONSTRUCTIONS.map((x) => (
            <button key={x.id} type="button" aria-pressed={id === x.id} onClick={() => setId(x.id)} style={pill(id === x.id)}>{x.label}</button>
          ))}
        </div>
        <DecCircuit n={c.n} gates={c.gates} maxWidth={c.n === 3 ? 560 : 340} step={c.n === 3 ? 30 : 34}
          tone={(g) => (g.g === 'cx' ? 'accent' : g.g === 'T' || g.g === 'Tdg' ? 'signal' : null)}
          title={`${c.label} from ${v.cnot} CNOTs and ${v.oneQubit} one-qubit gates.`} />
      </div>
      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="CNOTs">{v.cnot}</Fact>
          <Fact label="One-qubit gates">{v.oneQubit}</Fact>
          <Fact label="T and T† gates">{v.t}</Fact>
          <Fact label="Fewest CNOTs possible">{fewest === null ? '6 (Shende and Markov)' : fewest}</Fact>
          <Fact label="Equals the target">{v.ok ? 'yes' : 'no'}</Fact>
        </dl>
        <SettledReadout text={`${c.label}: ${v.cnot} CNOTs, ${v.t} T gates.`} />
      </div>
    </>
  )
}

function Search() {
  const [theta, setTheta] = useState(22.5)
  const [len, setLen] = useState(10)
  const [ran, setRan] = useState(null)
  const key = `${theta}|${len}`
  const rows = useMemo(() => (ran === key ? searchHT(rz(rad(theta)), len) : null), [ran, key, theta, len])
  const last = rows ? rows[rows.length - 1] : null
  const steps = rows ? rows.filter((r, i) => i === 0 || r.err < rows[i - 1].err - 1e-9) : []

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="Target Rz(θ), θ" value={theta} min={0} max={180} step={0.5} unit="°" aria="Target angle" onChange={setTheta} />
        <Dial label="Longest word" value={len} min={1} max={20} step={1} aria="Longest word" onChange={setLen} />
        <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setRan(key)}>Search</button>
      </div>
      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Best error">{last ? last.err.toFixed(3) : 'not yet'}</Fact>
          <Fact label="Best word">{last ? last.word || 'empty (do nothing)' : 'not yet'}</Fact>
          <Fact label="T gates in it">{last ? last.tCount : 'not yet'}</Fact>
          <Fact label="Words tried">{rows ? rows.reduce((s, r) => s + r.tried, 0).toLocaleString('en-US') : 'not yet'}</Fact>
        </dl>
        {rows && (
          <table style={{ marginTop: 12, fontSize: 13, borderCollapse: 'collapse' }}>
            <caption style={{ textAlign: 'left', color: 'var(--text-muted)', paddingBottom: 4 }}>Lengths where a better word appears</caption>
            <thead>
              <tr><th scope="col" style={{ textAlign: 'left', paddingRight: 16 }}>Length</th><th scope="col" style={{ textAlign: 'left', paddingRight: 16 }}>Error</th><th scope="col" style={{ textAlign: 'left' }}>Word</th></tr>
            </thead>
            <tbody className="font-mono">
              {steps.map((r) => (
                <tr key={r.length}><td style={{ paddingRight: 16 }}>{r.length}</td><td style={{ paddingRight: 16 }}>{r.err.toFixed(3)}</td><td>{r.word || '·'}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        <SettledReadout text={last ? `Rz(${theta} degrees), words up to ${len}: best error ${last.err.toFixed(3)}.` : ''} />
      </div>
    </>
  )
}

export default function DecompositionLab({ lesson }) {
  const [mode, setMode] = useState('one')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the count before you pick the gate, then read it." />

      <div role="group" aria-label="Bench" style={row}>
        {MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)} style={pill(mode === m.id)}>{m.label}</button>
        ))}
      </div>

      {mode === 'one' && <OneQubit />}
      {mode === 'cnot' && <CnotCircuits />}
      {mode === 'search' && <Search />}
    </div>
  )
}
