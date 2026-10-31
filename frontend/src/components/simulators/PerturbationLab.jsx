import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  twoLevel, exactOscillator, quarticFirst, quarticSecond, gaussianEnergy, bestGaussian, exactGround, percentAbove,
} from '../../lib/qm/approximation.js'

/*
 * The approximation lab: the Perturbation and Variational Methods lesson in
 * one bench.
 *
 * Two levels: energies 0 and Δ coupled by g; the lower level |a⟩ exactly
 * and at second order, with g/|Δ| as the test of whether to trust it.
 * Quartic oscillator: p²/2 + x²/2 + λx⁴, level n = 0 to 3, exact (by
 * diagonalising in 80 number states) against first and second order, with
 * the three curves against λ.
 * Variational: a Gaussian trial of width b in one of three potentials, its
 * ⟨H⟩ against b, the best width and the exact ground energy.
 *
 * Every number comes from lib/qm/approximation.js.
 */

const POTENTIALS = {
  quartic: { label: 'x⁴ alone', k: 0, lam: 1 },
  anharmonic: { label: 'x²/2 + 0.1x⁴', k: 1, lam: 0.1 },
  harmonic: { label: 'x²/2', k: 1, lam: 0 },
}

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
const num = (v, d = 4) => {
  if (!Number.isFinite(v)) return '·'
  const s = Math.abs(v).toFixed(d)
  return Number(s) === 0 ? s : `${v < 0 ? '−' : ''}${s}`
}

function Dial({ label, value, min, max, step, onChange, aria, digits = 2 }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={value.toFixed(digits)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 48, textAlign: 'right' }}>{num(value, digits)}</span>
    </label>
  )
}

/** A small plot of several curves over [x0, x1], with the current x marked. */
function CurvePlot({ curves, x0, x1, y0, y1, at, xLabel, label }) {
  const W = 320
  const H = 150
  const PAD = 34
  const sx = (x) => PAD + ((W - PAD - 8) * (x - x0)) / (x1 - x0)
  const sy = (y) => H - 22 - ((H - 34) * (Math.max(y0, Math.min(y1, y)) - y0)) / (y1 - y0)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '28rem', display: 'block', margin: '0 auto', width: '100%' }} role="img" aria-label={label}>
      <line x1={PAD} y1={H - 22} x2={W - 8} y2={H - 22} stroke="var(--border-strong)" />
      <line x1={PAD} y1={12} x2={PAD} y2={H - 22} stroke="var(--border-strong)" />
      <text x={PAD - 4} y={sy(y1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{num(y1, 2)}</text>
      <text x={PAD - 4} y={sy(y0) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{num(y0, 2)}</text>
      <text x={PAD} y={H - 8} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{num(x0, 2)}</text>
      <text x={W - 8} y={H - 8} fontSize="9" textAnchor="end" fill="var(--text-muted)">{num(x1, 2)} {xLabel}</text>
      {curves.map((c) => (
        <path key={c.key} d={c.pts.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join('')}
          fill="none" stroke={c.color} strokeWidth={c.width || 1.5} strokeDasharray={c.dash} />
      ))}
      <line x1={sx(at)} y1={12} x2={sx(at)} y2={H - 22} stroke="var(--signal)" />
    </svg>
  )
}

function TwoLevelBench() {
  const [delta, setDelta] = useState(1)
  const [g, setG] = useState(0.1)
  const r = twoLevel(delta, g)
  const ratio = delta === 0 ? Infinity : g / Math.abs(delta)
  const second = delta === 0 ? 'diverges' : num(r.secondA)
  return (
    <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <span className="section-eyebrow">Levels at 0 and Δ, coupled by g</span>
      <Dial label="Gap Δ" value={delta} min={-1} max={1} step={0.05} onChange={setDelta} aria="Gap Delta" />
      <Dial label="Coupling g" value={g} min={0} max={0.5} step={0.05} onChange={setG} aria="Coupling g" />
      <CurvePlot
        x0={-1} x1={1} y0={-1.2} y1={1.2} at={delta} xLabel="Δ"
        label={`Exact levels against Delta with g ${g.toFixed(2)}, and the second-order estimate for the level that starts at 0.`}
        curves={[
          { key: 'lo', color: 'var(--accent)', width: 2, pts: Array.from({ length: 101 }, (_, i) => { const d = -1 + i / 50; return [d, twoLevel(d, g).exact[0]] }) },
          { key: 'hi', color: 'var(--accent)', width: 2, pts: Array.from({ length: 101 }, (_, i) => { const d = -1 + i / 50; return [d, twoLevel(d, g).exact[1]] }) },
          { key: 's+', color: 'var(--text-secondary)', dash: '4 3', pts: Array.from({ length: 50 }, (_, i) => { const d = 0.02 + (0.98 * i) / 49; return [d, -(g * g) / d] }) },
          { key: 's-', color: 'var(--text-secondary)', dash: '4 3', pts: Array.from({ length: 50 }, (_, i) => { const d = -1 + (0.98 * i) / 49; return [d, -(g * g) / d] }) },
        ]}
      />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Solid: the exact levels. Dashed: second order for the level that starts at 0, −g²/Δ. The readout follows that level, |a⟩.
      </p>
      <dl style={facts}>
        <Fact label="Exact lower level">{num(r.exactA)}</Fact>
        <Fact label="Second order">{second}</Fact>
        <Fact label="Error">{delta === 0 ? '·' : num(Math.abs(r.secondA - r.exactA))}</Fact>
        <Fact label="g/|Δ|">{Number.isFinite(ratio) ? ratio.toFixed(2) : '∞'}</Fact>
        <Fact label="Gap between levels">{r.split.toFixed(3)}</Fact>
      </dl>
      <SettledReadout text={`Delta ${delta.toFixed(2)}, g ${g.toFixed(2)}: exact ${num(r.exactA)}, second order ${second}.`} />
    </div>
  )
}

function QuarticBench() {
  const [lam, setLam] = useState(0.1)
  const [n, setN] = useState(0)
  const exact = exactOscillator(lam, 'quartic')[n]
  const f1 = quarticFirst(n, lam)
  const f2 = quarticSecond(n, lam)
  const curve = useMemo(() => Array.from({ length: 21 }, (_, i) => {
    const l = i / 20
    return [l, exactOscillator(l, 'quartic', 40)[n]]
  }), [n])
  const lo = n + 0.5 - 1
  const hi = curve[20][1] + 1
  return (
    <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <span className="section-eyebrow">p²/2 + x²/2 + λx⁴</span>
      <div role="group" aria-label="Level" style={row}>
        <span className="section-eyebrow" style={{ minWidth: 90 }}>Level</span>
        {[0, 1, 2, 3].map((k) => (
          <button key={k} type="button" aria-pressed={n === k} onClick={() => setN(k)} style={pill(n === k)}>n = {k}</button>
        ))}
      </div>
      <Dial label="λ" value={lam} min={0} max={1} step={0.01} onChange={setLam} aria="Strength of the quartic term lambda" />
      <CurvePlot
        x0={0} x1={1} y0={lo} y1={hi} at={lam} xLabel="λ"
        label={`Level ${n} against lambda: exact, first order and second order.`}
        curves={[
          { key: 'ex', color: 'var(--accent)', width: 2, pts: curve },
          { key: 'f1', color: 'var(--text-secondary)', dash: '5 3', pts: Array.from({ length: 21 }, (_, i) => [i / 20, quarticFirst(n, i / 20)]) },
          { key: 'f2', color: 'var(--text-secondary)', dash: '1.5 2.5', pts: Array.from({ length: 101 }, (_, i) => [i / 100, quarticSecond(n, i / 100)]) },
        ]}
      />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Solid: exact, by diagonalising H in 80 oscillator states. Dashed: first order. Dotted: second order.
      </p>
      <dl style={facts}>
        <Fact label="Exact">{num(exact, 6)}</Fact>
        <Fact label="First order">{num(f1, 6)}</Fact>
        <Fact label="Second order">{num(f2, 6)}</Fact>
        <Fact label="First-order error">{num(Math.abs(f1 - exact), 6)}</Fact>
        <Fact label="Second-order error">{num(Math.abs(f2 - exact), 6)}</Fact>
        <Fact label="Closer to exact">{Math.abs(f2 - exact) < Math.abs(f1 - exact) ? 'Second' : 'First'}</Fact>
      </dl>
      <SettledReadout text={`Level ${n}, lambda ${lam.toFixed(2)}: exact ${num(exact, 6)}, first order ${num(f1, 6)}, second order ${num(f2, 6)}.`} />
    </div>
  )
}

function VariationalBench() {
  const [key, setKey] = useState('quartic')
  const [b, setB] = useState(1)
  const { k, lam } = POTENTIALS[key]
  const exact = useMemo(() => exactGround(k, lam), [k, lam])
  const best = useMemo(() => bestGaussian(k, lam), [k, lam])
  const e = gaussianEnergy(b, k, lam)
  const pts = useMemo(() => Array.from({ length: 171 }, (_, i) => {
    const x = 0.3 + i / 100
    return [x, gaussianEnergy(x, k, lam)]
  }), [k, lam])
  return (
    <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <span className="section-eyebrow">A Gaussian trial of width b</span>
      <div role="group" aria-label="Potential" style={row}>
        <span className="section-eyebrow" style={{ minWidth: 90 }}>Potential</span>
        {Object.entries(POTENTIALS).map(([id, p]) => (
          <button key={id} type="button" aria-pressed={key === id} onClick={() => setKey(id)} style={pill(key === id)}>{p.label}</button>
        ))}
      </div>
      <Dial label="Width b" value={b} min={0.3} max={2} step={0.01} onChange={setB} aria="Trial width b" />
      <CurvePlot
        x0={0.3} x1={2} y0={0} y1={2} at={b} xLabel="b"
        label={`Trial energy against width; the exact ground energy is ${exact.toFixed(4)}.`}
        curves={[
          { key: 'trial', color: 'var(--accent)', width: 2, pts },
          { key: 'exact', color: 'var(--signal)', dash: '4 3', pts: [[0.3, exact], [2, exact]] },
        ]}
      />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Solid: ⟨H⟩ for the Gaussian of width b. Dashed: the exact ground energy, by diagonalisation. The solid curve never goes below it.
      </p>
      <dl style={facts}>
        <Fact label="⟨H⟩ at this b">{num(e)}</Fact>
        <Fact label="Best width">{best.b.toFixed(3)}</Fact>
        <Fact label="Best ⟨H⟩">{num(best.E)}</Fact>
        <Fact label="Exact E0">{num(exact)}</Fact>
        <Fact label="Best is above exact by">{`${Math.abs(percentAbove(best.E, exact)).toFixed(1)}%`}</Fact>
      </dl>
      <SettledReadout text={`Width ${b.toFixed(2)}: trial energy ${num(e)}. Best ${num(best.E)}, exact ${num(exact)}.`} />
    </div>
  )
}

export default function PerturbationLab({ lesson }) {
  const [mode, setMode] = useState('two')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div role="group" aria-label="Mode" style={row}>
        {[['two', 'Two levels'], ['quartic', 'Quartic oscillator'], ['var', 'Variational']].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} style={pill(mode === k)}>{l}</button>
        ))}
      </div>

      {mode === 'two' && <TwoLevelBench />}
      {mode === 'quartic' && <QuarticBench />}
      {mode === 'var' && <VariationalBench />}
    </div>
  )
}
