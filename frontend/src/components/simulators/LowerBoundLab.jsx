import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  distancesForEveryItem, summedBound, successProbability, successCeiling, queryLowerBound,
  groverIterations, firstAllowedT, groverFirstReaching, parityTable, parityQueries,
} from '../../lib/quantum/lowerBounds.js'

/*
 * The lower bound lab: the hybrid argument and the parity bound, measured.
 *
 * Three modes.
 *  - Summed distance: choose N and T, run Grover once with nothing marked and
 *    once with each item marked, and add ‖ψ_T − ψ_T^x‖ over x against 2T√N.
 *  - Success curve: Grover's success against T, with the ceiling
 *    (1 + 2T√N)/N that every T-query algorithm obeys, the strip where it
 *    forbids success 2/3, and the (π/4)√N mark.
 *  - Parity: the pairing algorithm (Deutsch on T pairs) on every input of
 *    N = 2 or 4 bits.
 *
 * Every number comes from lib/quantum/lowerBounds.js.
 */

const MODES = [
  { id: 'sum', label: 'Distance sum' },
  { id: 'curve', label: 'Success curve' },
  { id: 'parity', label: 'Parity' },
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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }

function Dial({ label, value, min, max, onChange, aria }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 110 }}>{label}</span>
      <input type="range" min={min} max={max} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value}`} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 32, textAlign: 'right' }}>{value}</span>
    </label>
  )
}

function Curve({ N, T }) {
  const W = 420
  const H = 200
  const P = 34
  const Tmax = Math.max(groverIterations(N) * 2, T, 4)
  const sx = (t) => P + (W - 2 * P) * (t / Tmax)
  const sy = (p) => H - P - (H - 2 * P) * p
  const ts = Array.from({ length: Tmax + 1 }, (_, t) => t)
  const forbid = firstAllowedT(N)
  const opt = (Math.PI / 4) * Math.sqrt(N)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '30rem', width: '100%', display: 'block', margin: '0 auto' }}
      aria-label={`Success against queries for N ${N}. Forbidden below ${forbid} queries.`}>
      <rect x={P} y={P} width={Math.max(0, sx(forbid) - P)} height={H - 2 * P} fill="var(--surface-soft)" />
      <line x1={P} y1={H - P} x2={W - P} y2={H - P} stroke="var(--border)" />
      <line x1={P} y1={P} x2={P} y2={H - P} stroke="var(--border)" />
      <line x1={P} y1={sy(2 / 3)} x2={W - P} y2={sy(2 / 3)} stroke="var(--border-strong)" strokeDasharray="4 3" />
      <text x={P - 4} y={sy(2 / 3) + 3} fontSize="10" textAnchor="end" fill="var(--text-muted)">2/3</text>
      <line x1={sx(opt)} y1={P} x2={sx(opt)} y2={H - P} stroke="var(--accent)" strokeDasharray="2 3" />
      <text x={sx(opt)} y={P - 6} fontSize="10" textAnchor="middle" fill="var(--accent)">(π/4)√N</text>
      <polyline fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" points={ts.map((t) => `${sx(t)},${sy(successCeiling(N, t))}`).join(' ')} />
      <polyline fill="none" stroke="var(--signal)" strokeWidth="1" points={ts.map((t) => `${sx(t)},${sy(successProbability(N, t))}`).join(' ')} />
      <circle cx={sx(T)} cy={sy(successProbability(N, T))} r="5" fill="var(--signal)" />
      <text x={W / 2} y={H - 6} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">queries T (0 to {Tmax})</text>
    </svg>
  )
}

export default function LowerBoundLab({ lesson }) {
  const [mode, setMode] = useState('sum')
  const [N, setN] = useState(16)
  const [T, setT] = useState(1)
  const [pN, setPN] = useState(4)
  const [pT, setPT] = useState(1)

  const ds = useMemo(() => (mode === 'sum' ? distancesForEveryItem(N, T) : null), [mode, N, T])
  const sum = ds ? ds.reduce((a, b) => a + b, 0) : 0
  const table = parityTable(pN, Math.min(pT, pN / 2))
  const pTT = Math.min(pT, pN / 2)

  let readout
  if (mode === 'sum') readout = `N ${N}, T ${T}: summed distance ${sum.toFixed(3)}, bound ${summedBound(N, T).toFixed(3)}, success ${successProbability(N, T).toFixed(3)}.`
  else if (mode === 'curve') readout = `N ${N}, T ${T}: success ${successProbability(N, T).toFixed(3)}, ceiling ${successCeiling(N, T).toFixed(3)}. Forbidden below ${firstAllowedT(N)}.`
  else readout = `Parity of ${pN} bits with ${pTT} queries: worst ${table.worst}, average ${table.average}.`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the number before you move a slider, then read it." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Mode" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Mode</span>
          {MODES.map((m) => (
            <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)} style={pill(mode === m.id)}>
              {m.label}
            </button>
          ))}
        </div>
        {mode !== 'parity' ? (
          <>
            <Dial label="Items N" value={N} min={4} max={256} onChange={setN} aria="Items N" />
            <Dial label="Queries T" value={T} min={0} max={30} onChange={setT} aria="Queries T" />
          </>
        ) : (
          <>
            <div role="group" aria-label="Bits N" style={row}>
              <span className="section-eyebrow" style={{ minWidth: 80 }}>Bits</span>
              {[2, 4].map((n) => (
                <button key={n} type="button" aria-pressed={pN === n} onClick={() => setPN(n)} style={pill(pN === n)}>N = {n}</button>
              ))}
            </div>
            <Dial label="Queries T" value={pTT} min={0} max={pN / 2} onChange={setPT} aria="Parity queries T" />
          </>
        )}
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {mode === 'sum' && (
          <dl style={facts}>
            <Fact label="Each distance">{ds[0].toFixed(3)}</Fact>
            <Fact label="Summed distance">{sum.toFixed(3)}</Fact>
            <Fact label="Bound 2T√N">{summedBound(N, T).toFixed(3)}</Fact>
            <Fact label="Success probability">{successProbability(N, T).toFixed(3)}</Fact>
            <Fact label="Needed for 2/3">{(2 * N / 3 - 1).toFixed(3)}</Fact>
            <Fact label="Lower bound on T">{queryLowerBound(N).toFixed(3)}</Fact>
          </dl>
        )}
        {mode === 'curve' && (
          <>
            <Curve N={N} T={T} />
            <dl style={facts}>
              <Fact label="Success at T">{successProbability(N, T).toFixed(3)}</Fact>
              <Fact label="Ceiling at T">{successCeiling(N, T).toFixed(3)}</Fact>
              <Fact label="Forbidden below T">{firstAllowedT(N)}</Fact>
              <Fact label="Grover first reaches 2/3">{groverFirstReaching(N)}</Fact>
              <Fact label="Grover iterations">{groverIterations(N)}</Fact>
              <Fact label="Peak success">{successProbability(N, groverIterations(N)).toFixed(4)}</Fact>
            </dl>
          </>
        )}
        {mode === 'parity' && (
          <>
            <div role="list" aria-label="Success for each input" style={row}>
              {table.rows.map((r) => (
                <span key={r.x.join('')} role="listitem" className="font-mono"
                  style={{ ...pill(false), cursor: 'default', borderColor: r.p === 1 ? 'var(--signal)' : 'var(--border)' }}>
                  {r.x.join('')}: {r.p === 1 ? '1' : '½'}
                </span>
              ))}
            </div>
            <dl style={facts}>
              <Fact label="Worst input">{table.worst.toFixed(3)}</Fact>
              <Fact label="Average">{table.average.toFixed(3)}</Fact>
              <Fact label="Queries needed">{parityQueries(pN)}</Fact>
            </dl>
          </>
        )}
        <SettledReadout text={readout} />
      </div>
    </div>
  )
}
