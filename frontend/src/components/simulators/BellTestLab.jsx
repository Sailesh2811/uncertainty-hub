import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  lossyCorrelator, lossyChsh, winRate, noisyBell, playLossyChsh, PRODUCT_ZERO_PLUS,
} from '../../lib/quantum/bellInequality.js'
import { densityOf, PAIRS, matAdd, matScale, identity, seededRng } from '../../lib/quantum/densityMatrix.js'

/*
 * The Bell test lab: the CHSH experiment with every dial the chapter turns.
 *
 * Choose the shared state (Φ+, Ψ− or the product |0⟩|+⟩), its visibility v
 * (the state is mixed with I/4), the detector efficiency η (a silent
 * detector answers +1), and the four measurement angles. The lab gives the
 * four correlators, S and the game win rate ½ + S/8, and plays 1,000 rounds
 * of the game from the same probabilities.
 *
 * Every number comes from lib/quantum/bellInequality.js.
 */

const STATES = [
  { id: 'phi', label: 'Φ+', rho: () => densityOf(PAIRS['Φ+']) },
  { id: 'psi', label: 'Ψ−', rho: () => densityOf(PAIRS['Ψ−']) },
  { id: 'product', label: '|0⟩|+⟩', rho: () => PRODUCT_ZERO_PLUS },
]

const ANGLES = [
  { k: 'a0', label: 'Alice a0' },
  { k: 'a1', label: 'Alice a1' },
  { k: 'b0', label: 'Bob b0' },
  { k: 'b1', label: 'Bob b1' },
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
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: '12px 0 0', fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const fmt = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

function Dial({ label, value, min, max, step, onChange, aria, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 110 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value}${unit}`} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono">{step < 1 ? value.toFixed(2) : value}{unit}</span>
    </label>
  )
}

export default function BellTestLab({ lesson }) {
  const [state, setState] = useState('phi')
  const [v, setV] = useState(1)
  const [eta, setEta] = useState(1)
  const [ang, setAng] = useState({ a0: 0, a1: 90, b0: 45, b1: -45 })
  const [played, setPlayed] = useState(null)
  const [seed, setSeed] = useState(1)

  const base = STATES.find((s) => s.id === state).rho()
  const rho = state === 'phi' ? noisyBell(v) : matAdd(matScale(base, v), matScale(identity(4), (1 - v) / 4))
  const S = lossyChsh(rho, ang, eta)
  const key = JSON.stringify([state, v, eta, ang])
  const rows = [
    { k: 'E(a0, b0)', v: lossyCorrelator(rho, ang.a0, ang.b0, eta) },
    { k: 'E(a0, b1)', v: lossyCorrelator(rho, ang.a0, ang.b1, eta) },
    { k: 'E(a1, b0)', v: lossyCorrelator(rho, ang.a1, ang.b0, eta) },
    { k: 'E(a1, b1)', v: lossyCorrelator(rho, ang.a1, ang.b1, eta) },
  ]

  const play = () => {
    const wins = playLossyChsh(rho, ang, { eta, rounds: 1000, rng: seededRng(seed) })
    setPlayed({ key, wins })
    setSeed((s) => s + 1)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict S before you change a dial, then read it." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Shared state" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>State</span>
          {STATES.map((s) => (
            <button key={s.id} type="button" aria-pressed={state === s.id} onClick={() => setState(s.id)} style={pill(state === s.id)}>
              {s.label}
            </button>
          ))}
        </div>
        <Dial label="Visibility v" value={v} min={0} max={1} step={0.01} onChange={setV} aria="Visibility v" />
        <Dial label="Detector η" value={eta} min={0.5} max={1} step={0.01} onChange={setEta} aria="Detector efficiency eta" />
        {ANGLES.map(({ k, label }) => (
          <Dial key={k} label={label} value={ang[k]} min={-180} max={180} step={5} unit="°"
            onChange={(x) => setAng((prev) => ({ ...prev, [k]: x }))} aria={`${label} angle`} />
        ))}
        <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }}
          onClick={() => setAng({ a0: 0, a1: 90, b0: 45, b1: -45 })}>
          Set 0°, 90°, 45°, −45°
        </button>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <dl style={{ ...facts, margin: 0 }}>
          {rows.map((r) => <Fact key={r.k} label={r.k}>{fmt(r.v)}</Fact>)}
          <Fact label="S">{fmt(S)}</Fact>
          <Fact label="Verdict">{Math.abs(S) > 2 + 1e-9 ? 'Violates' : 'Within 2'}</Fact>
          <Fact label="Predicted win rate">{winRate(S).toFixed(3)}</Fact>
          <Fact label="Wins in 1,000 rounds">{played && played.key === key ? `${played.wins}` : 'not yet'}</Fact>
        </dl>
        <button type="button" className="btn-secondary btn-sm" style={{ marginTop: 12 }} onClick={play}>Play 1,000 rounds</button>
        <SettledReadout text={`${STATES.find((s) => s.id === state).label}, visibility ${v.toFixed(2)}, detectors ${eta.toFixed(2)}: S is ${fmt(S)}, predicted win rate ${winRate(S).toFixed(3)}.`} />
      </div>
    </div>
  )
}
