import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { pulseReport, findPiAmplitude, findBeta, amplitudeForAngleMHz, pulseAngle } from '../../lib/quantum/pulses.js'

/*
 * The pulse lab: one microwave pulse on a three-level transmon, with every
 * knob of the Pulses and DRAG chapter.
 *
 * Envelope (square or lifted Gaussian, σ = t_g/4), peak Rabi frequency,
 * length, detuning of the drive from the qubit, DRAG β (Q = β I′/α) and the
 * anharmonicity α. The lab propagates |0⟩, |1⟩ and |2⟩ through the pulse in
 * the rotating frame and shows the populations against time from |0⟩, the
 * final populations, the average gate fidelity to X (after the best virtual
 * Z corrections) and the leakage averaged over |0⟩ and |1⟩. Two buttons run
 * the calibrations of the chapter: a Rabi amplitude search and a β search.
 *
 * Every number comes from lib/quantum/pulses.js.
 */

const ALPHAS = [-200, -250, -340]
const W = 320
const H = 150
const PAD = 28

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const signed = (v, d = 2) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`

function Dial({ label, value, min, max, step, onChange, aria, unit = '', digits = 1 }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 120 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${signed(value, digits)}${unit}`} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 80, textAlign: 'right' }}>{signed(value, digits)}{unit}</span>
    </label>
  )
}

export default function PulseLab({ lesson }) {
  const [envelope, setEnvelope] = useState('square')
  const [rabiMHz, setRabi] = useState(25)
  const [tg, setTg] = useState(20)
  const [detMHz, setDet] = useState(0)
  const [beta, setBeta] = useState(0)
  const [alphaMHz, setAlpha] = useState(-250)

  const params = { envelope, tg, rabiMHz, detMHz, alphaMHz, beta }
  const r = useMemo(() => pulseReport({ envelope, tg, rabiMHz, detMHz, alphaMHz, beta, sample: 120 }), [envelope, tg, rabiMHz, detMHz, alphaMHz, beta])

  const sx = (t) => PAD + ((W - 2 * PAD) * t) / tg
  const sy = (p) => H - PAD - (H - 2 * PAD) * p
  const line = (k) => r.traj.map((s) => `${sx(s.t).toFixed(1)},${sy(s[k]).toFixed(1)}`).join(' ')
  const leak = r.leakage < 1e-3 ? r.leakage.toExponential(2) : r.leakage.toFixed(4)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the populations before you change a dial, then read them." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Envelope" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Envelope</span>
          {[['square', 'Square'], ['gaussian', 'Gaussian']].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={envelope === id} onClick={() => setEnvelope(id)} style={pill(envelope === id)}>{label}</button>
          ))}
        </div>
        <div role="group" aria-label="Anharmonicity" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}><span style={{ textTransform: 'none' }}>α</span></span>
          {ALPHAS.map((a) => (
            <button key={a} type="button" aria-pressed={alphaMHz === a} onClick={() => setAlpha(a)} style={pill(alphaMHz === a)}>−{-a} MHz</button>
          ))}
        </div>
        <Dial label="Peak Rabi f" value={rabiMHz} min={0} max={120} step={0.5} onChange={setRabi} aria="Peak Rabi frequency" unit=" MHz" digits={2} />
        <Dial label={<>Length t<sub>g</sub></>} value={tg} min={4} max={60} step={1} onChange={setTg} aria="Pulse length" unit=" ns" digits={0} />
        <Dial label="Detuning Δ/2π" value={detMHz} min={-20} max={20} step={0.5} onChange={setDet} aria="Detuning" unit=" MHz" digits={1} />
        <Dial label="DRAG β" value={beta} min={-1.5} max={0.5} step={0.05} onChange={setBeta} aria="DRAG beta" digits={3} />
        <div style={row}>
          <button type="button" className="btn-secondary btn-sm" onClick={() => setRabi(findPiAmplitude(params))}>Find π amplitude</button>
          <button type="button" className="btn-secondary btn-sm" onClick={() => setBeta(findBeta(params))} disabled={envelope === 'square'}>Find β</button>
          <button type="button" className="btn-secondary btn-sm" onClick={() => setRabi(amplitudeForAngleMHz(envelope, tg))}>Set area to π</button>
        </div>
        {envelope === 'square' && <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>A square envelope has no slope inside the pulse, so β does nothing to it.</p>}
      </div>

      <div className="soft-panel p-4 md:p-5">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 520, width: '100%', display: 'block', margin: '0 auto 12px' }}
          aria-label={`Populations against time from |0⟩. Final: P0 ${r.p0.toFixed(4)}, P1 ${r.p1.toFixed(4)}, P2 ${r.p2.toFixed(4)}.`}>
          <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
          <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
          <text x={PAD - 4} y={sy(1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>
          <text x={PAD - 4} y={sy(0) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">0</text>
          <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">time, 0 to {tg} ns</text>
          <polyline points={line('p0')} fill="none" stroke="var(--text-muted)" strokeWidth="1.6" />
          <polyline points={line('p1')} fill="none" stroke="var(--accent)" strokeWidth="2" />
          <polyline points={line('p2')} fill="none" stroke="var(--signal)" strokeWidth="2" strokeDasharray="4 2" />
          <text x={W - PAD} y={PAD - 10} fontSize="9" textAnchor="end" fill="var(--text-secondary)">grey P0, solid P1, dashed P2 (×1)</text>
        </svg>
        <dl style={facts}>
          <Fact label="P0">{r.p0.toFixed(4)}</Fact>
          <Fact label="P1">{r.p1.toFixed(4)}</Fact>
          <Fact label="P2">{r.p2.toExponential(2)}</Fact>
          <Fact label="Fidelity to X">{r.fidelity.toFixed(5)}</Fact>
          <Fact label="Leakage">{leak}</Fact>
          <Fact label="Pulse area">{(pulseAngle(envelope, tg, rabiMHz) / Math.PI).toFixed(3)} π</Fact>
        </dl>
        <SettledReadout text={`${envelope} pulse, ${tg} nanoseconds at ${rabiMHz.toFixed(2)} megahertz: P1 ${r.p1.toFixed(4)}, fidelity ${r.fidelity.toFixed(5)}, leakage ${leak}.`} />
      </div>
    </div>
  )
}
