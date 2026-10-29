import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  rippleAdd, toBits, bitString, shiftRegister,
  resonance, seriesQ, rlcResponse, lorentzGain, readings, logSpace, fitResonance, toCsv,
  invertingGain, nonInvertingGain, closedLoopBandwidth, gainAt, minus3dB, dB,
} from '../../lib/lab/electronics.js'

/*
 * The electronics bench: the Electronics for the Lab lesson as three virtual
 * benches, run the way they would be at a real one.
 *
 * Logic: choose two 2-bit numbers and read every wire of a ripple adder;
 * then set D and press Clock to step a 4-bit shift register, with a record
 * of every edge.
 * RLC: a series RLC (10 µH, 1 nF, choose R) swept over 31 frequencies from
 * 1.0 to 2.5 MHz. Each reading is the true gain with 2% seeded meter noise.
 * The bench fits f0 and Q to the readings and sets them beside theory.
 * Op amp: an amplifier on a 10 MHz GBW op amp, swept from 100 Hz to 100 MHz
 * over 41 frequencies with the same noise; read the gain and find the
 * −3 dB point from the readings.
 *
 * Readings tables copy as CSV. Every number comes from
 * lib/lab/electronics.js.
 */

const L = 10e-6
const C = 1e-9
const GBW = 10e6
const RIN = 1e3
const RLC_FREQS = logSpace(1e6, 2.5e6, 31)
const AMP_FREQS = logSpace(100, 1e8, 41)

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
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const cell = { padding: '3px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)' }

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 120 }}>{label}</span>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)} style={pill(o.value === value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

function SeedRow({ seed, setSeed }) {
  return (
    <div style={row}>
      <span className="section-eyebrow" style={{ minWidth: 120 }}>Seed</span>
      <span className="font-mono" aria-live="polite">seed {seed}</span>
      <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((s) => s + 1)}>New seed</button>
      <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed(1)} disabled={seed === 1}>Back to seed 1</button>
    </div>
  )
}

/** A readings table in a scroll box, with a button that copies it as CSV. */
function Readings({ caption, header, rows, csv }) {
  const [status, setStatus] = useState('')
  function copy() {
    if (!navigator.clipboard?.writeText) {
      setStatus('This browser cannot copy here. Select the table and copy it instead.')
      return
    }
    navigator.clipboard.writeText(csv).then(
      () => setStatus(`Copied ${rows.length} readings as CSV.`),
      () => setStatus('Copying was blocked. Select the table and copy it instead.'),
    )
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ maxHeight: 220, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 4 }}>
        <table aria-label={caption} style={{ borderCollapse: 'collapse', fontSize: 12.5, width: '100%' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)', position: 'sticky', top: 0, background: 'var(--surface-soft)' }}>
              {header.map((h) => <th key={h} scope="col" style={cell}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.join('|')} style={{ borderTop: '1px solid var(--border)' }}>
                {r.map((v, i) => <td key={i} style={cell}>{v}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={row}>
        <button type="button" className="btn-secondary btn-sm" onClick={copy}>Copy as CSV</button>
        <span role="status" aria-live="polite" style={{ fontSize: 12, color: 'var(--text-muted)' }}>{status}</span>
      </div>
    </div>
  )
}

/** Readings as dots and a model as a line, on a log frequency axis. */
function SweepPlot({ data, model, f1, f2, yMax, yLabel, label, logY = false, yMin = 0 }) {
  const W = 300
  const H = 140
  const lx = (f) => 30 + ((W - 40) * (Math.log10(f) - Math.log10(f1))) / (Math.log10(f2) - Math.log10(f1))
  const yv = (v) => (logY ? Math.log10(Math.max(v, 1e-9)) : v)
  const ly = (v) => H - 20 - ((H - 32) * (yv(v) - yv(yMin))) / (yv(yMax) - yv(yMin))
  let d = ''
  for (let i = 0; i <= 200; i += 1) {
    const f = f1 * (f2 / f1) ** (i / 200)
    d += `${i ? 'L' : 'M'}${lx(f).toFixed(1)} ${Math.max(8, ly(model(f))).toFixed(1)}`
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '26rem', display: 'block', margin: '0 auto', width: '100%' }} role="img" aria-label={label}>
      <line x1={30} y1={H - 20} x2={W - 10} y2={H - 20} stroke="var(--border-strong)" />
      <line x1={30} y1={8} x2={30} y2={H - 20} stroke="var(--border-strong)" />
      <text x={W - 10} y={H - 6} fontSize="8" textAnchor="end" fill="var(--text-secondary)">frequency, log scale</text>
      <text x={34} y={16} fontSize="8" fill="var(--text-secondary)">{yLabel}</text>
      <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.4" />
      {data.map((p) => <circle key={p.x} cx={lx(p.x)} cy={Math.max(8, ly(p.value))} r="2.2" fill="var(--signal)" />)}
    </svg>
  )
}

const VALUES = [0, 1, 2, 3].map((v) => ({ value: v, label: String(v) }))

function LogicBench() {
  const [a, setA] = useState(3)
  const [b, setB] = useState(2)
  const [d, setD] = useState(1)
  const [inputs, setInputs] = useState([])
  const r = rippleAdd(toBits(a, 2), toBits(b, 2))
  const states = shiftRegister(inputs)
  const now = states[states.length - 1]
  const rows = inputs.map((x, i) => [String(i + 1), String(x), bitString(states[i + 1])])
  const csv = toCsv(inputs.map((x, i) => ({ edge: i + 1, D: x, Q3Q2Q1Q0: bitString(states[i + 1]) })), ['edge', 'D', 'Q3Q2Q1Q0'])

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <span className="section-eyebrow">2-bit ripple adder</span>
      <Choice label="A" options={VALUES} value={a} onChange={setA} />
      <Choice label="B" options={VALUES} value={b} onChange={setB} />
      <dl style={facts}>
        <Fact label="A in binary">{bitString(toBits(a, 2))}</Fact>
        <Fact label="B in binary">{bitString(toBits(b, 2))}</Fact>
        <Fact label="Bit 0 sum, carry">{r.sum[0]}, {r.carries[1]}</Fact>
        <Fact label="Bit 1 sum, carry">{r.sum[1]}, {r.carry}</Fact>
        <Fact label="Result">{bitString([...r.sum, r.carry])}</Fact>
        <Fact label="Result in decimal">{r.value}</Fact>
      </dl>

      <span className="section-eyebrow">4-bit shift register</span>
      <Choice label="D input" options={[{ value: 0, label: '0' }, { value: 1, label: '1' }]} value={d} onChange={setD} />
      <div style={row}>
        <button type="button" className="btn-primary btn-sm" onClick={() => setInputs((xs) => [...xs, d])}>Clock</button>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setInputs([])} disabled={!inputs.length}>Reset</button>
      </div>
      <dl style={facts}>
        <Fact label="Clock edges">{inputs.length}</Fact>
        <Fact label="Register Q3 Q2 Q1 Q0">{bitString(now).split('').join(' ')}</Fact>
      </dl>
      {inputs.length > 0 && <Readings caption="Shift register record" header={['Edge', 'D', 'Q3 Q2 Q1 Q0']} rows={rows} csv={csv} />}
      <SettledReadout text={`${a} plus ${b} is ${r.value}. Register after ${inputs.length} edges: ${bitString(now)}.`} />
    </div>
  )
}

const pct = (v) => `${v < -0.05 ? '−' : ''}${Math.abs(v).toFixed(1)}%`

const RS = [{ value: 10, label: '10 Ω' }, { value: 20, label: '20 Ω' }, { value: 50, label: '50 Ω' }]

function RlcBench() {
  const [R, setR] = useState(10)
  const [seed, setSeed] = useState(1)
  const data = useMemo(() => readings((f) => rlcResponse(R, L, C, f).gain, RLC_FREQS, { seed }), [R, seed])
  const fit = useMemo(() => fitResonance(data), [data])
  const f0 = resonance(L, C)
  const Q = seriesQ(R, L, C)
  const rows = data.map((p) => [(p.x / 1e3).toFixed(1), p.value.toFixed(4)])
  const csv = toCsv(data.map((p) => ({ frequency_kHz: (p.x / 1e3).toFixed(1), gain: p.value })), ['frequency_kHz', 'gain'])

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={{ margin: 0, fontSize: 13 }}>
        Series RLC, L = 10 µH, C = 1 nF. The meter reads the voltage across R over the drive at 31 frequencies from 1.0 to 2.5 MHz, each with about 2% noise.
      </p>
      <Choice label="Resistance R" options={RS} value={R} onChange={setR} />
      <SeedRow seed={seed} setSeed={setSeed} />
      <SweepPlot data={data} model={(f) => lorentzGain(f, fit.f0, fit.Q)} f1={1e6} f2={2.5e6} yMax={1.1} yLabel="V across R / V drive"
        label={`31 readings from 1.0 to 2.5 megahertz with the fitted curve: f0 ${(fit.f0 / 1e6).toFixed(3)} megahertz, Q ${fit.Q.toFixed(2)}.`} />
      <dl style={facts}>
        <Fact label="Fitted f0">{(fit.f0 / 1e6).toFixed(3)} MHz</Fact>
        <Fact label="Theory f0">{(f0 / 1e6).toFixed(3)} MHz</Fact>
        <Fact label="Fitted Q">{fit.Q.toFixed(2)}</Fact>
        <Fact label="Theory Q">{Q.toFixed(2)}</Fact>
        <Fact label="Fitted bandwidth">{(fit.f0 / fit.Q / 1e3).toFixed(1)} kHz</Fact>
        <Fact label="Q off by">{pct(((fit.Q - Q) / Q) * 100)}</Fact>
      </dl>
      <Readings caption="RLC sweep readings" header={['Frequency, kHz', 'Gain']} rows={rows} csv={csv} />
      <SettledReadout text={`R ${R} ohms, seed ${seed}: fitted f0 ${(fit.f0 / 1e6).toFixed(3)} megahertz and Q ${fit.Q.toFixed(2)}, theory ${(f0 / 1e6).toFixed(3)} and ${Q.toFixed(2)}.`} />
    </div>
  )
}

const CONFIGS = [{ value: 'inv', label: 'Inverting' }, { value: 'non', label: 'Non-inverting' }]
const RFS = [{ value: 10e3, label: '10 kΩ' }, { value: 100e3, label: '100 kΩ' }, { value: 1e6, label: '1 MΩ' }]
const khz = (f) => (f >= 1e6 ? `${(f / 1e6).toPrecision(3)} MHz` : `${(f / 1e3).toPrecision(3)} kHz`)

function OpAmpBench() {
  const [config, setConfig] = useState('inv')
  const [rf, setRf] = useState(10e3)
  const [seed, setSeed] = useState(1)
  const g0 = config === 'inv' ? invertingGain(rf, RIN) : nonInvertingGain(rf, RIN)
  const fb = closedLoopBandwidth(GBW, rf, RIN)
  const data = useMemo(() => readings((f) => gainAt(g0, f, fb), AMP_FREQS, { seed }), [g0, fb, seed])
  const measured = minus3dB(data, g0)
  const rows = data.map((p) => [khz(p.x), p.value.toPrecision(4)])
  const csv = toCsv(data.map((p) => ({ frequency_Hz: Number(p.x.toPrecision(4)), gain: p.value })), ['frequency_Hz', 'gain'])

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={{ margin: 0, fontSize: 13 }}>
        An op amp with a 10 MHz gain-bandwidth product and Rin = 1 kΩ (Rg for the non-inverting circuit). The meter reads the gain size at 41 frequencies from 100 Hz to 100 MHz, each with about 2% noise.
      </p>
      <Choice label="Circuit" options={CONFIGS} value={config} onChange={setConfig} />
      <Choice label="Feedback Rf" options={RFS} value={rf} onChange={setRf} />
      <SeedRow seed={seed} setSeed={setSeed} />
      <SweepPlot data={data} model={(f) => gainAt(g0, f, fb)} f1={100} f2={1e8} yMax={2000} yMin={0.01} logY yLabel="gain size, log scale"
        label={`Gain ${Math.abs(g0).toFixed(0)} rolling off near ${khz(fb)}.`} />
      <dl style={facts}>
        <Fact label="Gain, theory">{g0 < 0 ? `−${Math.abs(g0)}` : g0}</Fact>
        <Fact label="Gain in dB">{dB(Math.abs(g0)).toFixed(1)} dB</Fact>
        <Fact label="Bandwidth, theory">{khz(fb)}</Fact>
        <Fact label="−3 dB point, from readings">{measured ? khz(measured) : '·'}</Fact>
        <Fact label="Gain × bandwidth">{khz(Math.abs(g0) * fb)}</Fact>
      </dl>
      <Readings caption="Op amp sweep readings" header={['Frequency', 'Gain size']} rows={rows} csv={csv} />
      <SettledReadout text={`Gain ${g0}, bandwidth ${khz(fb)}, measured minus 3 decibel point ${measured ? khz(measured) : 'none'}.`} />
    </div>
  )
}

const MODES = [
  { key: 'logic', label: 'Logic' },
  { key: 'rlc', label: 'RLC' },
  { key: 'opamp', label: 'Op amp' },
]

export default function ElectronicsBenchLab({ lesson }) {
  const [mode, setMode] = useState('logic')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then run the bench and read the numbers." />

      <div role="group" aria-label="Mode" style={row}>
        {MODES.map((m) => (
          <button key={m.key} type="button" aria-pressed={mode === m.key} onClick={() => setMode(m.key)} style={pill(mode === m.key)}>{m.label}</button>
        ))}
      </div>

      {mode === 'logic' && <LogicBench />}
      {mode === 'rlc' && <RlcBench />}
      {mode === 'opamp' && <OpAmpBench />}
    </div>
  )
}
