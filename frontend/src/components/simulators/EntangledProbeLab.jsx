import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  ghzParity, fringePeriod, ghzVisibility, qubitCoherence, ghzDeltaPhi, productDeltaPhi, sampleParity, seededRng,
  twistedMoments, principalVariances, varianceAt, winelandXi2, toDb,
} from '../../lib/quantum/entangledProbes.js'

/*
 * The entangled probe lab, in two modes.
 *
 * GHZ: N qubits (1 to 8) in (|0…0⟩ + |1…1⟩)/√2, phase φ per qubit,
 * independent dephasing at rate γ (per ms) for a run of t ms. The lab draws
 * the parity fringe e^(−Nγt) cos Nφ, takes seeded batches of 200 parity shots,
 * and compares the best error per shot, 1/(N e^(−Nγt)) for GHZ against
 * 1/(√N e^(−γt)) for N separate qubits, for every N from 1 to 8.
 *
 * Squeezing: N spins (2 to 100) in the symmetric subspace, twisted by
 * exp(−iμ Jz²/2), read along J_θ = cos θ Jz + sin θ Jy. The lab draws the
 * uncertainty ellipse and the variance against θ, and gives the Wineland
 * parameter ξ² = N Var(J_θ)/⟨Jx⟩² in decibels.
 *
 * Every number comes from lib/quantum/entangledProbes.js.
 */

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const signed = (v, d = 3) => `${v < -0.5 * 10 ** -d ? '−' : ''}${Math.abs(v).toFixed(d)}`

function Dial({ label, value, min, max, step, onChange, aria, digits = 2, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value.toFixed(digits)}${unit}`} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 56, textAlign: 'right' }}>{signed(value, digits)}{unit}</span>
    </label>
  )
}

const PW = 320
const PH = 150
const PAD = 28

function FringePlot({ N, phi, V, sample }) {
  const sx = (p) => PAD + (PW - 2 * PAD) * (p / Math.PI)
  const sy = (v) => PH / 2 - (PH / 2 - 18) * v
  const pts = []
  for (let i = 0; i <= 200; i += 1) {
    const p = (Math.PI * i) / 200
    pts.push((i === 0 ? 'M' : 'L') + sx(p).toFixed(1) + ',' + sy(ghzParity(N, p, V)).toFixed(1))
  }
  return (
    <svg viewBox={`0 0 ${PW} ${PH}`} role="img" style={{ maxWidth: '24rem', width: '100%', display: 'block', marginInline: 'auto' }}
      aria-label={`Parity fringe for N ${N} with visibility ${V.toFixed(3)}. At phase ${phi.toFixed(2)} the mean parity is ${ghzParity(N, phi, V).toFixed(3)}.`}>
      <line x1={PAD} y1={sy(0)} x2={PW - PAD} y2={sy(0)} stroke="var(--border)" />
      <line x1={PAD} y1={sy(1)} x2={PAD} y2={sy(-1)} stroke="var(--border)" />
      <text x={PAD - 4} y={sy(1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>
      <text x={PAD - 4} y={sy(-1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">−1</text>
      <path d={pts.join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2" />
      <circle cx={sx(phi)} cy={sy(ghzParity(N, phi, V))} r="4.5" fill="var(--accent)" />
      {sample !== null && <circle cx={sx(phi)} cy={sy(sample)} r="4" fill="none" stroke="var(--signal)" strokeWidth="2" />}
      <text x={sx(0)} y={PH - 4} fontSize="9" textAnchor="middle" fill="var(--text-muted)">0</text>
      <text x={sx(Math.PI)} y={PH - 4} fontSize="9" textAnchor="middle" fill="var(--text-muted)">π</text>
      <text x={PW / 2} y={PH - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">phase per qubit φ</text>
    </svg>
  )
}

function ErrorBars({ gamma, t }) {
  const Ns = [1, 2, 3, 4, 5, 6, 7, 8]
  const rows = Ns.map((n) => ({ n, g: ghzDeltaPhi(n, ghzVisibility(n, gamma, t)), p: productDeltaPhi(n, qubitCoherence(gamma, t)) }))
  const top = Math.min(3, Math.max(...rows.map((r) => Math.max(r.g, r.p))))
  const bw = (PW - 2 * PAD) / Ns.length
  const sy = (v) => PH - 22 - (PH - 40) * Math.min(1, v / top)
  return (
    <svg viewBox={`0 0 ${PW} ${PH}`} role="img" style={{ maxWidth: '24rem', width: '100%', display: 'block', marginInline: 'auto' }}
      aria-label="Best error per shot against N, GHZ beside separate qubits.">
      <line x1={PAD} y1={PH - 22} x2={PW - PAD} y2={PH - 22} stroke="var(--border)" />
      {rows.map((r, i) => (
        <g key={r.n}>
          <rect x={PAD + i * bw + 4} y={sy(r.g)} width={bw / 2 - 5} height={PH - 22 - sy(r.g)} fill="var(--accent)" />
          <rect x={PAD + i * bw + bw / 2} y={sy(r.p)} width={bw / 2 - 5} height={PH - 22 - sy(r.p)} fill="var(--text-muted)" />
          <text x={PAD + i * bw + bw / 2} y={PH - 10} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{r.n}</text>
        </g>
      ))}
      <text x={PAD} y={12} fontSize="9" fill="var(--text-secondary)">δφ per shot (shorter is better): GHZ blue, separate grey</text>
    </svg>
  )
}

function Ellipse({ mom, theta, N }) {
  const pv = principalVariances(mom)
  const S = 60 / Math.max(Math.sqrt(N / 4), 1) / 2 // untwisted disc is 30 px
  const deg = (pv.theta * 180) / Math.PI
  const cx = 90
  const cy = 75
  const r = 60
  return (
    <svg viewBox="0 0 180 150" role="img" style={{ maxWidth: '12rem', width: '100%', display: 'block', marginInline: 'auto' }}
      aria-label={`Uncertainty ellipse in the Jy, Jz plane. Readout axis at ${Math.round((theta * 180) / Math.PI)} degrees from Jz.`}>
      <defs><clipPath id="probe-lab-clip"><circle cx={cx} cy={cy} r={r} /></clipPath></defs>
      <circle cx={cx} cy={cy} r={r} fill="var(--surface-soft)" stroke="var(--border)" />
      <g clipPath="url(#probe-lab-clip)">
        <circle cx={cx} cy={cy} r={30} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" />
        <ellipse cx={0} cy={0} rx={Math.sqrt(pv.max) * S} ry={Math.sqrt(Math.max(pv.min, 0)) * S}
          transform={`translate(${cx} ${cy}) rotate(${deg})`} fill="var(--signal)" fillOpacity="0.25" stroke="var(--signal)" strokeWidth="1.5" />
        <line x1={cx - r * Math.sin(theta)} y1={cy + r * Math.cos(theta)} x2={cx + r * Math.sin(theta)} y2={cy - r * Math.cos(theta)}
          stroke="var(--accent)" strokeWidth="1.5" />
      </g>
      <text x={cx + r + 2} y={cy - 3} fontSize="9" fill="var(--text-muted)">Jy</text>
      <text x={cx + 3} y={cy - r + 9} fontSize="9" fill="var(--text-muted)">Jz</text>
    </svg>
  )
}

function VarianceCurve({ mom, theta, N }) {
  const W = 240
  const H = 150
  const lo = -Math.PI / 2
  const sx = (a) => 24 + (W - 34) * ((a - lo) / Math.PI)
  const sy = (x) => H - 22 - (H - 40) * Math.min(1, Math.max(0, (toDb(x) + 20) / 40))
  const pts = []
  for (let i = 0; i <= 180; i += 1) {
    const a = lo + (Math.PI * i) / 180
    pts.push((i === 0 ? 'M' : 'L') + sx(a).toFixed(1) + ',' + sy(winelandXi2(N, mom, varianceAt(mom, a))).toFixed(1))
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '16rem', width: '100%', display: 'block', marginInline: 'auto' }}
      aria-label="Squeezing in decibels against the readout angle.">
      <line x1={24} y1={sy(1)} x2={W - 10} y2={sy(1)} stroke="var(--border-strong)" strokeDasharray="4 3" />
      <text x={W - 10} y={sy(1) - 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">0 dB</text>
      <text x={20} y={sy(0.01) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">−20</text>
      <text x={20} y={sy(100) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">20</text>
      <path d={pts.join(' ')} fill="none" stroke="var(--signal)" strokeWidth="2" />
      <line x1={sx(theta)} y1={14} x2={sx(theta)} y2={H - 22} stroke="var(--accent)" />
      <text x={sx(lo)} y={H - 8} fontSize="9" textAnchor="middle" fill="var(--text-muted)">−90°</text>
      <text x={sx(0)} y={H - 8} fontSize="9" textAnchor="middle" fill="var(--text-muted)">0°</text>
      <text x={sx(Math.PI / 2)} y={H - 8} fontSize="9" textAnchor="middle" fill="var(--text-muted)">90°</text>
    </svg>
  )
}

function GhzMode() {
  const [N, setN] = useState(4)
  const [phi, setPhi] = useState(0.2)
  const [gamma, setGamma] = useState(0)
  const [t, setT] = useState(1)
  const [shots, setShots] = useState(null)
  const [seed, setSeed] = useState(1)

  const V = ghzVisibility(N, gamma, t)
  const mean = ghzParity(N, phi, V)
  const g = ghzDeltaPhi(N, V)
  const p = productDeltaPhi(N, qubitCoherence(gamma, t))
  const key = JSON.stringify([N, phi, gamma, t])
  const sample = shots && shots.key === key ? shots.mean : null

  const take = () => {
    const s = sampleParity(mean, 200, seededRng(seed))
    setShots({ key, mean: s.mean })
    setSeed((x) => x + 1)
  }

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="Qubits N" value={N} min={1} max={8} step={1} onChange={setN} aria="Qubits N" digits={0} />
        <Dial label="Phase per qubit φ" value={phi} min={0} max={3.14} step={0.01} onChange={setPhi} aria="Phase per qubit phi" />
        <Dial label="Dephasing γ (1/ms)" value={gamma} min={0} max={0.5} step={0.01} onChange={setGamma} aria="Dephasing rate gamma" />
        <Dial label="Run time t (ms)" value={t} min={0} max={5} step={0.1} onChange={setT} aria="Run time t" digits={1} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <FringePlot N={N} phi={phi} V={V} sample={sample} />
        <dl style={facts}>
          <Fact label="Relative phase Nφ">{(N * phi).toFixed(2)}</Fact>
          <Fact label="Visibility">{V.toFixed(3)}</Fact>
          <Fact label="Mean parity">{signed(mean)}</Fact>
          <Fact label="Fringe period">{fringePeriod(N).toFixed(3)}</Fact>
          <Fact label="Parity from 200 shots">{sample === null ? 'not yet' : signed(sample)}</Fact>
          <Fact label="GHZ δφ per shot">{g.toFixed(3)}</Fact>
          <Fact label="Separate δφ per shot">{p.toFixed(3)}</Fact>
          <Fact label="Better per shot">{N === 1 ? 'Same' : g < p ? 'GHZ' : 'Separate'}</Fact>
        </dl>
        <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={take}>Take 200 shots</button>
        <ErrorBars gamma={gamma} t={t} />
        <SettledReadout text={`N ${N}, visibility ${V.toFixed(3)}: mean parity ${signed(mean)}. Error per shot ${g.toFixed(3)} for GHZ, ${p.toFixed(3)} for separate qubits.`} />
      </div>
    </>
  )
}

function SqueezeMode() {
  const [N, setN] = useState(100)
  const [mu, setMu] = useState(0)
  const [deg, setDeg] = useState(0)
  const mom = twistedMoments(N, mu)
  const theta = (deg * Math.PI) / 180
  const v = varianceAt(mom, theta)
  const xi2 = winelandXi2(N, mom, v)
  const pv = principalVariances(mom)
  const best = winelandXi2(N, mom)
  const bestDeg = mu === 0 ? 0 : Math.round((pv.theta * 180) / Math.PI)

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="Spins N" value={N} min={2} max={100} step={1} onChange={setN} aria="Spins N" digits={0} />
        <Dial label="Twisting μ" value={mu} min={0} max={0.4} step={0.005} onChange={setMu} aria="Twisting strength mu" digits={3} />
        <Dial label="Readout angle θ" value={deg} min={-90} max={90} step={1} onChange={setDeg} aria="Readout angle theta" digits={0} unit="°" />
        <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setDeg(bestDeg)}>
          Turn to the best angle
        </button>
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, alignItems: 'center' }}>
          <Ellipse mom={mom} theta={theta} N={N} />
          <VarianceCurve mom={mom} theta={theta} N={N} />
        </div>
        <dl style={facts}>
          <Fact label="⟨Jx⟩">{mom.jx.toFixed(2)}</Fact>
          <Fact label={<>Var(J<sub>θ</sub>)</>}>{v.toFixed(3)}</Fact>
          <Fact label="ξ² at θ">{xi2.toFixed(3)}</Fact>
          <Fact label="ξ² at θ in dB">{signed(toDb(xi2), 2)}</Fact>
          <Fact label="Best ξ²">{best.toFixed(3)}</Fact>
          <Fact label="Best ξ² in dB">{signed(toDb(best), 2)}</Fact>
          <Fact label="Best angle">{signed(mu === 0 ? 0 : (pv.theta * 180) / Math.PI, 1)}°</Fact>
          <Fact label="Verdict">{xi2 < 1 - 1e-9 ? 'Squeezed: entangled' : 'No gain at this angle'}</Fact>
        </dl>
        <SettledReadout text={`N ${N}, twist ${mu.toFixed(3)}, readout ${deg} degrees: xi squared ${xi2.toFixed(3)}, ${signed(toDb(xi2), 2)} decibels. Best ${best.toFixed(3)}.`} />
      </div>
    </>
  )
}

export default function EntangledProbeLab({ lesson }) {
  const [mode, setMode] = useState('ghz')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Commit to a prediction, then set the dials and read the numbers." />

      <div role="group" aria-label="Lab mode" style={row}>
        <span className="section-eyebrow" style={{ minWidth: 80 }}>Mode</span>
        <button type="button" aria-pressed={mode === 'ghz'} onClick={() => setMode('ghz')} style={pill(mode === 'ghz')}>GHZ probe</button>
        <button type="button" aria-pressed={mode === 'squeeze'} onClick={() => setMode('squeeze')} style={pill(mode === 'squeeze')}>Spin squeezing</button>
      </div>

      {mode === 'ghz' ? <GhzMode /> : <SqueezeMode />}
    </div>
  )
}
