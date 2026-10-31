import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  thresholdCurrent, liPower, dBm, stepResponse, measuredDelay, measuredRinging, turnOnDelay, relaxation,
  mzmTransfer, mzmLevels, constellation, simulateSer, serTheory, fromDb,
} from '../../lib/comm/transmitters.js'
import { svgStyle, scales, path } from '../chapters/figures/deShared.js'
import Axes from '../chapters/figures/DeAxes.jsx'
import TxIq from '../chapters/figures/TxIq.jsx'
import { num, sci } from '../chapters/figures/nlShared.js'

/*
 * The transmitter lab: Transmitters and Modulation on three benches.
 *
 * Laser: the lesson's laser from lib/comm/transmitters.js. A current slider
 * reads the LI curve; a step from a chosen bias to 30 or 40 mA is solved from
 * the rate equations, with the half-power time, the threshold-crossing
 * formula and the ringing frequency against the small-signal one.
 *
 * Modulator: a Mach-Zehnder modulator with Vπ = 4 V. Bias, swing and
 * visibility set the two output levels and the extinction ratio.
 *
 * Constellation: a format and an SNR; 4,000 seeded symbols through white
 * Gaussian noise, decided by the nearest point, against the closed form.
 *
 * Every number comes from lib/comm/transmitters.js.
 */

const MODES = [['laser', 'Laser'], ['mzm', 'Modulator'], ['iq', 'Constellation']]
const BIASES = [[0, '0 mA'], [10, '10 mA'], [20, '20 mA'], [28, '28 mA']]
const TARGETS = [[30, '30 mA'], [40, '40 mA']]
const VIS = [[1, 'v = 1'], [0.99, 'v = 0.99'], [0.95, 'v = 0.95']]
const FORMATS = [['bpsk', 'BPSK'], ['qpsk', 'QPSK'], ['qam16', '16-QAM'], ['qam64', '64-QAM']]
const SNRS = [[8, '8 dB'], [14, '14 dB'], [18, '18 dB'], [22, '22 dB']]
const SEEDS = [[1, 'Seed 1'], [2, 'Seed 2'], [3, 'Seed 3']]
const VPI = 4

/** Three significant figures, switching to powers of ten below 10⁻³. */
const sig = (v) => (v >= 1e-3 ? v.toPrecision(3) : sci(v, 2))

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

const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 96 }}>{label}</span>
      {options.map(([k, l]) => (
        <button key={String(k)} type="button" aria-pressed={value === k} onClick={() => onChange(k)} style={pill(value === k)}>{l}</button>
      ))}
    </div>
  )
}

function Fact({ id, label, children }) {
  return (
    <div>
      <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
      <dd className="font-mono" style={{ margin: 0, overflowWrap: 'anywhere' }} data-fact={id}>{children}</dd>
    </div>
  )
}

function Slider({ label, value, min, max, step, onChange, digits = 0, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 96 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={`${num(value, digits)}${unit}`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 60, textAlign: 'right' }}>{num(value, digits)}{unit}</span>
    </label>
  )
}

function LaserBench() {
  const [mA, setMA] = useState(30)
  const [bias, setBias] = useState(0)
  const [target, setTarget] = useState(30)
  const P = liPower(mA / 1e3) * 1e3
  const I = target / 1e3
  const run = stepResponse(bias / 1e3, I)
  const delay = measuredDelay(run, I)
  const ring = measuredRinging(run)
  const Pf = liPower(I) * 1e3
  const peak = Math.max(...run.map((p) => p.P * 1e3))
  const top = Math.max(8, Math.ceil(peak / 4) * 4)
  const s = scales({ W: 280, H: 170, padL: 26, padR: 8, padT: 10, padB: 26, x0: 0, x1: 3, y0: 0, y1: top })
  const d = run.map((p, i) => `${i ? 'L' : 'M'}${s.sx(p.t * 1e9).toFixed(1)} ${s.sy(Math.min(top, p.P * 1e3)).toFixed(1)}`).join('')
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Current" value={mA} min={0} max={40} step={1} onChange={setMA} unit=" mA" />
      <dl style={facts}>
        <Fact id="ith" label="Threshold (mA)">{num(thresholdCurrent() * 1e3, 2)}</Fact>
        <Fact id="power" label="Power (mW)">{num(P, 2)}</Fact>
        <Fact id="dbm" label="Power (dBm)">{P > 0 ? num(dBm(P), 2) : 'no light'}</Fact>
      </dl>
      <Choice label="Bias" options={BIASES} value={bias} onChange={setBias} />
      <Choice label="Step to" options={TARGETS} value={target} onChange={setTarget} />
      <svg viewBox="0 0 280 170" style={svgStyle(20)} role="img" aria-label={`Step from ${bias} to ${target} milliamps, settling at ${num(Pf, 2)} milliwatts.`}>
        <Axes s={s} xTicks={[0, 1, 2, 3]} yTicks={[0, top / 2, top]} xLabel="time (ns)" yLabel="power (mW)" />
        <line x1={s.left} y1={s.sy(Pf)} x2={s.right} y2={s.sy(Pf)} stroke="var(--text-secondary)" strokeDasharray="4 3" />
        <path d={d} fill="none" stroke="var(--accent)" strokeWidth="1.5" />
      </svg>
      <dl style={facts}>
        <Fact id="half" label="Half power at (ns)">{delay ? num(delay * 1e9, 2) : 'already lasing'}</Fact>
        <Fact id="formula" label="Threshold reached, formula (ns)">{num(turnOnDelay(bias / 1e3, I) * 1e9, 2)}</Fact>
        <Fact id="peak" label="Peak power (mW)">{num(peak, 2)}</Fact>
        <Fact id="ring" label="Ringing (GHz)">{ring ? num(ring.f / 1e9, 2) : '·'}</Fact>
        <Fact id="fr" label="Small-signal fR (GHz)">{num(relaxation(I).fR / 1e9, 2)}</Fact>
      </dl>
      <SettledReadout text={`Step from ${bias} to ${target} mA: ringing ${ring ? num(ring.f / 1e9, 2) : 'none'} GHz.`} />
    </div>
  )
}

function MzmBench() {
  const [bias, setBias] = useState(2)
  const [swing, setSwing] = useState(2)
  const [v, setV] = useState(1)
  const lv = mzmLevels(bias, swing, VPI, v)
  const s = scales({ W: 280, H: 160, padL: 26, padR: 8, padT: 10, padB: 26, x0: 0, x1: 8, y0: 0, y1: 1.05 })
  const lo = bias - swing / 2
  const hi = bias + swing / 2
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Bias" value={bias} min={0} max={6} step={0.5} onChange={setBias} digits={1} unit=" V" />
      <Slider label="Swing" value={swing} min={0} max={4} step={0.5} onChange={setSwing} digits={1} unit=" V" />
      <Choice label="Visibility" options={VIS} value={v} onChange={setV} />
      <svg viewBox="0 0 280 160" style={svgStyle(20)} role="img" aria-label={`Modulator transfer curve, bias ${bias} volts, swing ${swing} volts.`}>
        <rect x={s.sx(Math.max(0, lo))} y={s.top} width={Math.max(0, s.sx(Math.min(8, hi)) - s.sx(Math.max(0, lo)))} height={s.bottom - s.top} fill="var(--accent)" opacity="0.1" />
        <Axes s={s} xTicks={[0, 2, 4, 6, 8]} yTicks={[0, 0.5, 1]} xLabel="voltage (V)" yLabel="transmission" />
        <path d={path((V) => mzmTransfer(V, VPI, v), 0, 8, s.sx, s.sy, 200)} fill="none" stroke="var(--accent)" strokeWidth="1.6" />
        <line x1={s.sx(bias)} y1={s.bottom} x2={s.sx(bias)} y2={s.top} stroke="var(--text-secondary)" strokeDasharray="3 2" />
      </svg>
      <dl style={facts}>
        <Fact id="hi" label="Higher level">{num(lv.hi, 3)}</Fact>
        <Fact id="lo" label="Lower level">{num(lv.lo, 3)}</Fact>
        <Fact id="er" label="Extinction ratio (dB)">{Number.isFinite(lv.erDb) ? num(lv.erDb, 1) : 'infinite'}</Fact>
      </dl>
      <SettledReadout text={`Bias ${bias} V, swing ${swing} V: extinction ${Number.isFinite(lv.erDb) ? `${num(lv.erDb, 1)} dB` : 'infinite'}.`} />
    </div>
  )
}

function IqBench() {
  const [key, setKey] = useState('qam16')
  const [snr, setSnr] = useState(14)
  const [seed, setSeed] = useState(1)
  const c = constellation(key)
  const r = simulateSer(key, snr, 4000, seed)
  const theory = serTheory(key, fromDb(snr))
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Format" options={FORMATS} value={key} onChange={setKey} />
      <Choice label="SNR" options={SNRS} value={snr} onChange={setSnr} />
      <Choice label="Seed" options={SEEDS} value={seed} onChange={setSeed} />
      <TxIq points={c.points} received={r.received} span={1.6}
        ariaLabel={`${c.name} at ${snr} decibels: ${r.errors} of ${r.n} symbols decided wrongly.`} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Filled dots: the first 400 received symbols decided correctly. Open rings: decided wrongly.
      </p>
      <dl style={facts}>
        <Fact id="errors" label="Wrong symbols">{`${r.errors} of ${r.n.toLocaleString('en-US')}`}</Fact>
        <Fact id="ser" label="Measured symbol error rate">{num(r.ser, 5)}</Fact>
        <Fact id="theory" label="Theory">{sig(theory)}</Fact>
        <Fact id="bits" label="Bits per symbol">{c.bits}</Fact>
      </dl>
      <SettledReadout text={`${c.name} at ${snr} dB, seed ${seed}: ${r.errors} wrong of ${r.n}.`} />
    </div>
  )
}

export default function TransmitterLab({ lesson }) {
  const [mode, setMode] = useState('laser')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'laser' && <LaserBench />}
      {mode === 'mzm' && <MzmBench />}
      {mode === 'iq' && <IqBench />}
    </div>
  )
}
