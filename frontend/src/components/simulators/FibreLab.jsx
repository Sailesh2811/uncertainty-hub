import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  numericalAperture, acceptanceAngle, vNumber, V_CUTOFF, cutoffWavelength, modeCount, modeFieldDiameter,
  DISPERSION, dispersionD, chromaticSpread, bitRateLimit, beta2, propagatePulse,
  BANDS, gridChannels, wdmCapacity,
} from '../../lib/comm/fibres.js'
import { svgStyle, scales } from '../chapters/figures/deShared.js'
import Axes from '../chapters/figures/DeAxes.jsx'
import { num, whole } from '../chapters/figures/nlShared.js'

/*
 * The fibre lab: Fibres and Multiplexing on three benches.
 *
 * Waveguide: core index, cladding index, core radius and wavelength; NA, the
 * acceptance angle, V on a gauge against the 2.405 cut-off, single or
 * multimode, the mode count, the cut-off wavelength and the mode field
 * diameter.
 *
 * Dispersion: fibre type, length, source linewidth and bit rate; D at
 * 1550 nm, the spread |D| L Δλ, the bit-rate limit and whether the chosen bit
 * rate fits, with a 25 ps Gaussian pulse propagated numerically.
 *
 * WDM: band, grid spacing, rate per polarisation and polarisation
 * multiplexing; channel count and total capacity.
 *
 * Every number comes from lib/comm/fibres.js.
 */

const MODES = [['guide', 'Waveguide'], ['disp', 'Dispersion'], ['wdm', 'WDM']]
const LAMBDAS = [[0.85, '850 nm'], [1.31, '1310 nm'], [1.55, '1550 nm']]
const LENGTHS = [[10, '10 km'], [50, '50 km'], [100, '100 km']]
const LINEWIDTHS = [[0.01, '0.01 nm'], [0.1, '0.1 nm'], [1, '1 nm']]
const RATES = [[2.5, '2.5 Gb/s'], [10, '10 Gb/s'], [40, '40 Gb/s']]
const SPACINGS = [[100, '100 GHz'], [50, '50 GHz'], [12.5, '12.5 GHz']]
const CH_RATES = [[10, '10 Gb/s'], [100, '100 Gb/s']]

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

function Slider({ label, value, min, max, step, onChange, digits = 2, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 96 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={`${num(value, digits)}${unit}`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 64, textAlign: 'right' }}>{num(value, digits)}{unit}</span>
    </label>
  )
}

function GuideBench() {
  const [n1, setN1] = useState(1.468)
  const [n2, setN2] = useState(1.463)
  const [a, setA] = useState(4.1)
  const [lambda, setLambda] = useState(1.55)
  const ok = n1 > n2
  const NA = ok ? numericalAperture(n1, n2) : 0
  const V = vNumber(a, lambda, NA)
  const single = V < V_CUTOFF
  const top = Math.max(4, Math.ceil(V + 1))
  const W = 280
  const gx = (v) => 16 + ((W - 32) * v) / top
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Core index n1" value={n1} min={1.45} max={1.5} step={0.001} onChange={setN1} digits={3} />
      <Slider label="Cladding index n2" value={n2} min={1.44} max={1.49} step={0.001} onChange={setN2} digits={3} />
      <Slider label="Core radius a" value={a} min={2} max={31.25} step={0.05} onChange={setA} digits={2} unit=" µm" />
      <Choice label="Wavelength" options={LAMBDAS} value={lambda} onChange={setLambda} />
      <svg viewBox={`0 0 ${W} 48`} style={svgStyle(19)} role="img" aria-label={`V is ${num(V, 2)}; one mode below 2.405.`}>
        <line x1={16} y1={28} x2={W - 16} y2={28} stroke="var(--border-strong)" />
        <rect x={16} y={22} width={gx(V_CUTOFF) - 16} height={12} fill="var(--surface-soft)" />
        <line x1={gx(V_CUTOFF)} y1={16} x2={gx(V_CUTOFF)} y2={40} stroke="var(--text-secondary)" strokeDasharray="3 2" />
        <text x={gx(V_CUTOFF)} y={12} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">2.405</text>
        <text x={18} y={46} fontSize="8" fill="var(--text-muted)">single-mode</text>
        <circle cx={gx(Math.min(V, top))} cy={28} r="4.5" fill="var(--signal)" />
      </svg>
      <dl style={facts}>
        <Fact id="na" label="NA">{ok ? num(NA, 3) : 'needs n1 > n2'}</Fact>
        <Fact id="acc" label="Acceptance angle">{ok ? `${num(acceptanceAngle(n1, n2), 1)}°` : '·'}</Fact>
        <Fact id="v" label="V">{num(V, 2)}</Fact>
        <Fact id="kind" label="Fibre">{!ok ? 'no guiding' : single ? 'Single-mode' : 'Multimode'}</Fact>
        <Fact id="modes" label="Modes, about V²/2">{!ok ? '·' : single ? '1' : whole(modeCount(V))}</Fact>
        <Fact id="cutoff" label="Cut-off wavelength">{ok ? `${whole(cutoffWavelength(a, NA) * 1000)} nm` : '·'}</Fact>
        <Fact id="mfd" label="Mode field diameter">{ok && single && V > 1.2 ? `${num(modeFieldDiameter(a, V), 1)} µm` : '·'}</Fact>
      </dl>
      <SettledReadout text={`n1 ${num(n1, 3)}, n2 ${num(n2, 3)}, a ${num(a, 2)} micrometres, ${Math.round(lambda * 1000)} nanometres: V ${num(V, 2)}, ${single ? 'single-mode' : 'multimode'}.`} />
    </div>
  )
}

function DispersionBench() {
  const [fib, setFib] = useState('smf')
  const [L, setL] = useState(100)
  const [dl, setDl] = useState(0.1)
  const [rate, setRate] = useState(10)
  const D = dispersionD(1550, DISPERSION[fib])
  const spread = chromaticSpread(D, L, dl)
  const limit = spread > 0 ? bitRateLimit(spread) : Infinity
  const fits = rate * 1e9 <= limit
  const b2 = beta2(D, 1550)
  const run = Math.abs(b2) > 1e-6 ? propagatePulse(25, b2, L, { N: 256, span: 1600 }) : null
  const s = scales({ W: 280, H: 140, padL: 26, padR: 8, padT: 8, padB: 26, x0: -200, x1: 200, y0: 0, y1: 1.05 })
  const line = (I) => run.t.map((x, i) => [x, I[i]]).filter(([x]) => x >= -200 && x <= 200)
    .map(([x, y], i) => `${i ? 'L' : 'M'}${s.sx(x).toFixed(1)} ${s.sy(y).toFixed(1)}`).join('')
  const fmtSpread = spread >= 1e-9 ? `${num(spread * 1e9, 2)} ns` : `${num(spread * 1e12, 1)} ps`
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Fibre" options={Object.entries(DISPERSION).map(([k, v]) => [k, v.name])} value={fib} onChange={setFib} />
      <Choice label="Length" options={LENGTHS} value={L} onChange={setL} />
      <Choice label="Source linewidth" options={LINEWIDTHS} value={dl} onChange={setDl} />
      <Choice label="Bit rate" options={RATES} value={rate} onChange={setRate} />
      {run && (
        <svg viewBox="0 0 280 140" style={svgStyle(19)} role="img" aria-label={`A 25 picosecond pulse after ${L} kilometres is ${num(run.ratio, 2)} times wider.`}>
          <Axes s={s} xTicks={[-200, 0, 200]} fmtX={(t) => (t < 0 ? `−${-t}` : String(t))} yTicks={[0, 1]} xLabel="time (ps)" yLabel="intensity" />
          <path d={line(run.input)} fill="none" stroke="var(--text-secondary)" strokeDasharray="4 3" />
          <path d={line(run.output)} fill="none" stroke="var(--accent)" strokeWidth="1.6" />
        </svg>
      )}
      <dl style={facts}>
        <Fact id="d" label="D at 1550 nm, ps/(nm km)">{num(D, 2)}</Fact>
        <Fact id="spread" label="Spread |D| L Δλ">{fmtSpread}</Fact>
        <Fact id="limit" label="Bit-rate limit 1/(2Δτ)">{Number.isFinite(limit) ? `${num(limit / 1e9, 2)} Gb/s` : 'no limit from D'}</Fact>
        <Fact id="fits" label="Chosen bit rate">{fits ? 'Fits' : 'Too fast for this spread'}</Fact>
        <Fact id="pulse" label="25 ps pulse, width ratio">{run ? num(run.ratio, 2) : '1.00'}</Fact>
      </dl>
      <SettledReadout text={`${DISPERSION[fib].name}, ${L} km, linewidth ${dl} nm: spread ${fmtSpread}, ${fits ? 'the bit rate fits' : 'the bit rate is too fast'}.`} />
    </div>
  )
}

function WdmBench() {
  const [band, setBand] = useState('C')
  const [sp, setSp] = useState(100)
  const [r, setR] = useState(10)
  const [pm, setPm] = useState(false)
  const n = gridChannels(BANDS[band], sp).length
  const cap = wdmCapacity(n, r, pm)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Band" options={Object.keys(BANDS).map((k) => [k, BANDS[k].name])} value={band} onChange={setBand} />
      <Choice label="Spacing" options={SPACINGS} value={sp} onChange={setSp} />
      <Choice label="Rate per polarisation" options={CH_RATES} value={r} onChange={setR} />
      <Choice label="Polarisations" options={[[false, 'One'], [true, 'Two (PM)']]} value={pm} onChange={setPm} />
      <dl style={facts}>
        <Fact id="channels" label="Channels on the grid">{n}</Fact>
        <Fact id="capacity" label="Total capacity">{cap >= 1000 ? `${num(cap / 1000, 2)} Tb/s` : `${whole(cap)} Gb/s`}</Fact>
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        The rate per channel must fit its spacing: a 100 Gb/s channel needs roughly 50 GHz of spectrum with today&apos;s formats, so 100 Gb/s on a 12.5 GHz grid is not a real system. The bench only multiplies.
      </p>
      <SettledReadout text={`${BANDS[band].name}, ${sp} gigahertz: ${n} channels, ${cap >= 1000 ? `${num(cap / 1000, 2)} terabits` : `${whole(cap)} gigabits`} per second.`} />
    </div>
  )
}

export default function FibreLab({ lesson }) {
  const [mode, setMode] = useState('guide')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'guide' && <GuideBench />}
      {mode === 'disp' && <DispersionBench />}
      {mode === 'wdm' && <WdmBench />}
    </div>
  )
}
