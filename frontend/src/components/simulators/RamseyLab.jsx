import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  detuningHz, ramseyPhase, echoPhase, ramseyContrast, echoContrast, optimalWait,
  simulateScan, fitField, modelP1,
} from '../../lib/quantum/ramsey.js'
import { t2DecoupledUs, t1Us } from '../chapters/figures/nvMath.js'

/*
 * The Ramsey lab: a single NV spin measuring a field.
 *
 * Set the field B, the longest wait of the scan, T2*, the contrast C0 and the
 * shots per point. Run scan sweeps the wait from 0 to τ max in 41 points,
 * draws each point from a binomial with the model probability (seeded: the
 * first scan uses seed 1, each further press the next seed), and fits B by
 * maximum likelihood with C0 and T2* taken as calibrated. The error bar is
 * 1/√(Fisher information), and the sensitivity is that error times the square
 * root of the total sensing time Σ n τ (no dead time counted).
 *
 * Echo on: π/2, τ/2, π, τ/2, π/2. The field becomes B sin(2πft); f = 0 is a
 * static field, which the echo cancels. The echo coherence decays as
 * exp(−τ/T2) with T2 from the diamond lesson's model (about 30 times T2*,
 * capped by T1 at room temperature).
 *
 * Every number comes from lib/quantum/ramsey.js.
 */

const POINTS = 41
const SHOT_CHOICES = [50, 200, 1000]
const W = 320
const H = 170
const PAD = 30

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

function Dial({ label, value, min, max, step, onChange, aria, unit = '', digits = 1 }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 120 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value}${unit}`} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 72, textAlign: 'right' }}>{value.toFixed(digits)}{unit}</span>
    </label>
  )
}

const echoT2Us = (t2StarUs) => t2DecoupledUs(t2StarUs, 1, t1Us(300))

const fmtNt = (t) => `${(t * 1e9).toFixed(1)} nT`

export default function RamseyLab({ lesson }) {
  const [bUt, setB] = useState(10)
  const [tauMaxUs, setTauMax] = useState(4)
  const [t2StarUs, setT2Star] = useState(10)
  const [c0, setC0] = useState(1)
  const [shots, setShots] = useState(200)
  const [echo, setEcho] = useState(false)
  const [fKhz, setF] = useState(0)
  const [seed, setSeed] = useState(1)
  const [run, setRun] = useState(null)

  const t2Us = echoT2Us(t2StarUs)
  const settings = { echo, fHz: fKhz * 1e3, t2StarS: t2StarUs * 1e-6, t2S: t2Us * 1e-6, c0 }
  const b = bUt * 1e-6
  const tauMax = tauMaxUs * 1e-6
  const delta = detuningHz(b)
  const phaseEnd = echo ? echoPhase(b, settings.fHz, tauMax) : ramseyPhase(delta, tauMax)
  const contrastEnd = echo ? echoContrast(tauMax, settings.t2S, c0) : ramseyContrast(tauMax, settings.t2StarS, c0)
  const best = optimalWait(settings.t2StarS)
  const key = JSON.stringify([bUt, tauMaxUs, t2StarUs, c0, shots, echo, fKhz])
  const current = run && run.key === key ? run : null

  const scan = () => {
    const data = simulateScan(b, settings, { tauMaxS: tauMax, points: POINTS, shots, seed })
    const fit = fitField(data, settings)
    setRun({ key, data, fit })
    setSeed((s) => s + 1)
  }

  const sx = (t) => PAD + ((W - 2 * PAD) * t) / tauMax
  const sy = (p) => H - PAD - (H - 2 * PAD) * p
  const curve = (bb) => Array.from({ length: 201 }, (_, i) => {
    const t = (tauMax * i) / 200
    return `${sx(t)},${sy(modelP1(bb, t, settings))}`
  }).join(' ')

  const fitText = !current
    ? 'not yet'
    : Number.isFinite(current.fit.error)
      ? `${(current.fit.field * 1e6).toFixed(3)} ± ${(current.fit.error * 1e6).toFixed(3)} µT`
      : 'no information'
  const sensText = current && Number.isFinite(current.fit.error) ? `${fmtNt(current.fit.sensitivity)}/√Hz` : current ? 'no information' : 'not yet'
  const offText = current && Number.isFinite(current.fit.error)
    ? `${(Math.abs(current.fit.field - b) / current.fit.error).toFixed(2)} σ`
    : current ? 'no information' : 'not yet'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the reading before you press Run scan, then compare." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Sequence" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Sequence</span>
          <button type="button" aria-pressed={!echo} onClick={() => setEcho(false)} style={pill(!echo)}>Ramsey</button>
          <button type="button" aria-pressed={echo} onClick={() => setEcho(true)} style={pill(echo)}>Hahn echo</button>
        </div>
        <Dial label="Field B" value={bUt} min={0} max={20} step={0.1} onChange={setB} aria="Field B in microtesla" unit=" µT" />
        {echo && <Dial label="Field frequency f" value={fKhz} min={0} max={500} step={5} onChange={setF} aria="Field frequency in kilohertz" unit=" kHz" digits={0} />}
        <Dial label="Longest wait τ max" value={tauMaxUs} min={0.5} max={20} step={0.5} onChange={setTauMax} aria="Longest wait in microseconds" unit=" µs" />
        <Dial label="T2*" value={t2StarUs} min={0.5} max={20} step={0.5} onChange={setT2Star} aria="T2 star in microseconds" unit=" µs" />
        <Dial label="Contrast C0" value={c0} min={0.1} max={1} step={0.05} onChange={setC0} aria="Contrast C0" digits={2} />
        <div role="group" aria-label="Shots per point" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Shots</span>
          {SHOT_CHOICES.map((s) => (
            <button key={s} type="button" aria-pressed={shots === s} onClick={() => setShots(s)} style={pill(shots === s)}>{s} per point</button>
          ))}
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '30rem', width: '100%', display: 'block', marginInline: 'auto' }}
          aria-label={current ? `Scan of ${POINTS} points. Fitted field ${fitText}.` : 'The model fringe. Press Run scan to take data.'}>
          <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
          <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
          {[0, 0.5, 1].map((p) => (
            <text key={p} x={PAD - 4} y={sy(p) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{p}</text>
          ))}
          <text x={PAD} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">0</text>
          <text x={W - PAD} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{tauMaxUs} µs</text>
          <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">wait τ</text>
          <text x={6} y={PAD - 10} fontSize="9" fill="var(--text-secondary)">P(1)</text>
          <polyline points={curve(b)} fill="none" stroke="var(--border-strong)" strokeDasharray="4 3" />
          {current && Number.isFinite(current.fit.error) && (
            <polyline points={curve(current.fit.field)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
          )}
          {current && current.data.map((d) => (
            <circle key={d.tau} cx={sx(d.tau)} cy={sy(d.frac)} r="2.6" fill="var(--signal)" />
          ))}
        </svg>
        <button type="button" className="btn-secondary btn-sm" style={{ margin: '12px 0' }} onClick={scan}>Run scan</button>

        <dl style={facts}>
          <Fact label="Detuning δ = γB">{(delta / 1e3).toFixed(1)} kHz</Fact>
          <Fact label="Fringe period 1/δ">{delta > 0 ? `${(1e6 / delta).toFixed(3)} µs` : '·'}</Fact>
          <Fact label="Phase at τ max">{phaseEnd < -5e-4 ? '−' : ''}{Math.abs(phaseEnd).toFixed(3)} rad</Fact>
          <Fact label="Contrast at τ max">{contrastEnd.toFixed(3)}</Fact>
          <Fact label="Best Ramsey wait T2*/2">{(best * 1e6).toFixed(2)} µs</Fact>
          <Fact label="Echo T2">{t2Us.toFixed(0)} µs</Fact>
          <Fact label="Fitted field">{fitText}</Fact>
          <Fact label="Fit off by">{offText}</Fact>
          <Fact label="Sensitivity">{sensText}</Fact>
        </dl>
        <SettledReadout text={`Field ${bUt} microtesla, ${echo ? 'echo' : 'Ramsey'}, phase at the longest wait ${phaseEnd.toFixed(3)} radians, contrast ${contrastEnd.toFixed(3)}. Fitted field ${fitText}.`} />
      </div>
    </div>
  )
}
