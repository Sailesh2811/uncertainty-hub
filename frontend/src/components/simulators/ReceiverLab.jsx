import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  PIN_DEFAULT, budget, dbmToW, wToDbm, sensitivity, dominantNoise, apdBudget, optimumGain, excessNoise,
  eyeStream, eyeOpening, eyeBer,
} from '../../lib/comm/receivers.js'
import { svgStyle, scales, path } from '../chapters/figures/deShared.js'
import Axes from '../chapters/figures/DeAxes.jsx'
import RxEyePlot from '../chapters/figures/RxEyePlot.jsx'
import { num, berText, NOISE_NAMES } from '../chapters/figures/rxShared.js'
import { sci, whole } from '../chapters/figures/nlShared.js'

/*
 * The receiver lab: Receivers and Noise on three benches.
 *
 * Receiver: a PIN receiver at 1550 nm (R = 1.00 A/W, 10 nA dark current,
 * noise figure 2). Set the average received power, the bit rate, the
 * temperature and the TIA feedback resistor; read the current in a 1, the
 * three noise terms, the largest, Q, the BER and the sensitivity at Q = 6.
 *
 * APD: the same receiver with an avalanche gain M and a multiplication
 * material kA; Q against M with the best gain marked.
 *
 * Eye: a seeded NRZ stream through a single-pole receiver of chosen
 * bandwidth with Gaussian noise of chosen σ: the eye of 64 bits, the
 * noiseless opening, and the errors counted in 40,000 bits beside the
 * predicted BER.
 *
 * Every number comes from lib/comm/receivers.js.
 */

const MODES = [['rx', 'Receiver'], ['apd', 'APD'], ['eye', 'Eye']]
const RATES = [[2.5e9, '2.5 Gb/s'], [10e9, '10 Gb/s'], [40e9, '40 Gb/s']]
const TEMPS = [[77, '77 K'], [300, '300 K']]
const RFS = [[250, '250 Ω'], [500, '500 Ω'], [1000, '1,000 Ω']]
const KAS = [[0.7, 'kA = 0.7'], [0.2, 'kA = 0.2']]
const FCS = [[0.25, '0.25 B'], [0.35, '0.35 B'], [0.5, '0.5 B'], [0.7, '0.7 B']]
const SIGMAS = [[0.1, 'σ = 0.1'], [0.15, 'σ = 0.15'], [0.2, 'σ = 0.2']]
const EYE_BITS = 40000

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
      <span className="section-eyebrow" style={{ minWidth: 110 }}>{label}</span>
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

function Slider({ label, value, min, max, step, onChange, digits = 1, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 110 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={`${num(value, digits)}${unit}`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 70, textAlign: 'right' }}>{num(value, digits)}{unit}</span>
    </label>
  )
}

function ReceiverBench() {
  const [p, setP] = useState(-25)
  const [rate, setRate] = useState(10e9)
  const [tK, setT] = useState(300)
  const [rf, setRf] = useState(500)
  const rx = { ...PIN_DEFAULT, bitRate: rate, tK, rfOhm: rf }
  const b = budget(rx, dbmToW(p))
  const top = dominantNoise(b)
  const sens = wToDbm(sensitivity(rx, 6))
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Average power" value={p} min={-35} max={-5} step={0.5} onChange={setP} unit=" dBm" />
      <Choice label="Bit rate" options={RATES} value={rate} onChange={setRate} />
      <Choice label="Temperature" options={TEMPS} value={tK} onChange={setT} />
      <Choice label="Feedback resistor" options={RFS} value={rf} onChange={setRf} />
      <dl style={facts}>
        <Fact id="i1" label="Current in a 1 (µA)">{num(b.i1 * 1e6, 3)}</Fact>
        <Fact id="thermal" label="Thermal noise (µA)">{num(b.thermal * 1e6, 3)}</Fact>
        <Fact id="shot" label="Signal shot noise (µA)">{num(b.shot1 * 1e6, 3)}</Fact>
        <Fact id="dark" label="Dark-current noise (nA)">{num(b.dark * 1e9, 2)}</Fact>
        <Fact id="dominant" label="Largest noise">{NOISE_NAMES[top]}</Fact>
        <Fact id="q" label="Q">{num(b.q, 2)}</Fact>
        <Fact id="ber" label="Bit error rate">{berText(b.ber)}</Fact>
        <Fact id="sens" label="Sensitivity at Q = 6 (dBm)">{num(sens, 2)}</Fact>
      </dl>
      <SettledReadout text={`At ${num(p, 1)} dBm and ${rate / 1e9} Gb/s: Q ${num(b.q, 2)}, bit error rate ${berText(b.ber)}, largest noise ${NOISE_NAMES[top]}.`} />
    </div>
  )
}

function ApdBench() {
  const [p, setP] = useState(-30)
  const [kA, setKa] = useState(0.7)
  const [m, setM] = useState(1)
  const pW = dbmToW(p)
  const at = apdBudget(PIN_DEFAULT, pW, m, kA)
  const best = optimumGain(PIN_DEFAULT, pW, kA)
  const qOf = (x) => apdBudget(PIN_DEFAULT, pW, x, kA).q
  const yTop = Math.max(8, Math.ceil(best.q + 1))
  const s = scales({ W: 280, H: 170, padL: 26, padR: 10, padT: 10, padB: 26, x0: 1, x1: 60, y0: 0, y1: yTop })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Average power" value={p} min={-40} max={-20} step={1} onChange={setP} digits={0} unit=" dBm" />
      <Choice label="Material" options={KAS} value={kA} onChange={setKa} />
      <Slider label="Gain M" value={m} min={1} max={60} step={0.5} onChange={setM} />
      <svg viewBox="0 0 280 170" style={svgStyle(20)} role="img" aria-label={`Q against gain at ${p} dBm; the best gain is ${num(best.m, 1)}.`}>
        <Axes s={s} xTicks={[1, 20, 40, 60]} yTicks={[0, 6]} xLabel="gain M" yLabel="Q" />
        <line x1={s.left} y1={s.sy(6)} x2={s.right} y2={s.sy(6)} stroke="var(--text-secondary)" strokeDasharray="3 3" />
        <path d={path(qOf, 1, 60, s.sx, s.sy, 200)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <circle cx={s.sx(m)} cy={s.sy(at.q)} r="3.5" fill="var(--signal)" />
      </svg>
      <dl style={facts}>
        <Fact id="f" label="Excess noise F(M)">{num(excessNoise(m, kA), 2)}</Fact>
        <Fact id="q" label="Q at this gain">{num(at.q, 2)}</Fact>
        <Fact id="best-m" label="Best gain">{num(best.m, 1)}</Fact>
        <Fact id="best-q" label="Q at the best gain">{num(best.q, 2)}</Fact>
      </dl>
      <SettledReadout text={`Gain ${num(m, 1)}: Q ${num(at.q, 2)}. Best gain ${num(best.m, 1)} gives Q ${num(best.q, 2)}.`} />
    </div>
  )
}

function EyeBench() {
  const [fc, setFc] = useState(0.7)
  const [sigma, setSigma] = useState(0.15)
  const [seed, setSeed] = useState(1)
  const stream = eyeStream({ bits: 64, spb: 16, fc, sigma, seed })
  const open = eyeOpening(stream)
  const run = eyeBer({ bits: EYE_BITS, fc, sigma, seed })
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Bandwidth" options={FCS} value={fc} onChange={setFc} />
      <Choice label="Noise" options={SIGMAS} value={sigma} onChange={setSigma} />
      <div style={row}>
        <span className="section-eyebrow" style={{ minWidth: 110 }}>Seed</span>
        <span className="font-mono" aria-live="polite">seed {seed}</span>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((x) => x + 1)}>New seed</button>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed(1)} disabled={seed === 1}>Back to seed 1</button>
      </div>
      <RxEyePlot stream={stream} label={`Eye diagram at a bandwidth of ${fc} times the bit rate with noise ${sigma}.`} />
      <dl style={facts}>
        <Fact id="opening" label="Eye opening without noise">{num(open.opening, 3)}</Fact>
        <Fact id="errors" label={`Errors in ${whole(run.n)} bits`}>{whole(run.errors)}</Fact>
        <Fact id="measured" label="Measured BER">{run.errors ? sci(run.measured, 2) : '0'}</Fact>
        <Fact id="predicted" label="Predicted BER">{sci(run.predicted, 2)}</Fact>
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Bandwidth is in units of the bit rate B, noise in units of the 1 level. The noise is held fixed so the eye shows the effect of bandwidth alone.
      </p>
      <SettledReadout text={`Bandwidth ${fc} B, noise ${sigma}: opening ${num(open.opening, 3)}, ${whole(run.errors)} errors.`} />
    </div>
  )
}

export default function ReceiverLab({ lesson }) {
  const [mode, setMode] = useState('rx')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number on the bench." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'rx' && <ReceiverBench />}
      {mode === 'apd' && <ApdBench />}
      {mode === 'eye' && <EyeBench />}
    </div>
  )
}
