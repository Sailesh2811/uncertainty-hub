import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { describeText, num } from '../chapters/figures/obShared.js'
import {
  H, linear, deg, through, transmitted, describePolarisation, seededRng, reading, sweep, range, fitCosine,
  fitCoherence, toCsv, SOURCES, sourceLc, fringesFor, wavelengthFromFringes, visibilityAt, mzVisibility,
  machZehnder, photonCounts, NOISE,
} from '../../lib/lab/optics.js'

/*
 * The optical bench lab: QTM 06's last lesson as a virtual table.
 *
 * Polarisation bench: a laser (horizontal) or a lamp (unpolarised), three
 * slots on a rail for a polariser or a wave plate at any angle, and a power
 * meter. Michelson bench: move a mirror, count fringes, estimate λ; set an
 * arm imbalance and sweep it to measure the coherence length. Mach-Zehnder
 * bench: phase, imbalance and a polarisation turn; sweep the phase and fit
 * the visibility, or send single photons and count clicks.
 *
 * Every reading is the true value from lib/lab/optics.js with seeded detector
 * noise (1% plus a 2 µW floor), so a given seed always gives the same table.
 * Sweeps go into a readings table that can be copied as CSV, with a plot and
 * a least-squares fit. The source power is 1.000 mW throughout.
 */

const P0 = 1 // mW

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const cell = { padding: '3px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)' }

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 110 }}>{label}</span>
      {options.map(([k, l]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} style={pill(value === k)}>{l}</button>
      ))}
    </div>
  )
}

function Dial({ label, value, min, max, step, onChange, aria, digits = 0, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 150 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value.toFixed(digits)}${unit}`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 72, textAlign: 'right' }}>{value.toFixed(digits)}{unit}</span>
    </label>
  )
}

function SeedRow({ seed, setSeed }) {
  return (
    <div style={row}>
      <span className="section-eyebrow" style={{ minWidth: 110 }}>Detector noise</span>
      <span className="font-mono" aria-live="polite">seed {seed}</span>
      <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((s) => s + 1)}>New seed</button>
      <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed(1)} disabled={seed === 1}>Back to seed 1</button>
    </div>
  )
}

/* Readings as points, the fitted curve as a line. */
function Plot({ xs, ys, fit, xMax, xLabel, yLabel, label }) {
  const W = 300
  const Hh = 150
  const L = 34
  const B = 22
  const top = Math.max(0.05, ...ys, ...(fit ? xs.map(fit) : [])) * 1.1
  const sx = (x) => L + ((W - L - 8) * x) / xMax
  const sy = (y) => Hh - B - ((Hh - B - 8) * Math.max(0, y)) / top
  let d = ''
  if (fit) {
    for (let i = 0; i <= 120; i += 1) {
      const x = (xMax * i) / 120
      d += `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(fit(x)).toFixed(1)}`
    }
  }
  return (
    <svg viewBox={`0 0 ${W} ${Hh}`} style={{ maxWidth: '24rem', display: 'block', margin: '0 auto', width: '100%' }} role="img" aria-label={label}>
      <line x1={L} y1={sy(0)} x2={W - 8} y2={sy(0)} stroke="var(--border-strong)" />
      <line x1={L} y1={8} x2={L} y2={sy(0)} stroke="var(--border-strong)" />
      <text x={L - 4} y={sy(0) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">0</text>
      <text x={L - 4} y={sy(top / 1.1) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{num(top / 1.1, 2)}</text>
      <text x={L} y={Hh - 8} fontSize="8" fill="var(--text-muted)">0</text>
      <text x={W - 8} y={Hh - 8} fontSize="8" textAnchor="end" fill="var(--text-muted)">{xMax}</text>
      <text x={(L + W) / 2} y={Hh - 4} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{xLabel}</text>
      <text x={L + 4} y={14} fontSize="8" fill="var(--text-secondary)">{yLabel}</text>
      {fit && <path d={d} fill="none" stroke="var(--accent)" strokeWidth="1.4" />}
      {xs.map((x, i) => <circle key={x} cx={sx(x)} cy={sy(ys[i])} r="2.8" fill="var(--signal)" />)}
    </svg>
  )
}

function ReadingsTable({ headers, rows, label }) {
  const [copied, setCopied] = useState('')
  const csv = toCsv(headers, rows)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(csv)
      setCopied('Copied the table as CSV.')
    } catch {
      setCopied('Copying is blocked here. Open Show CSV and copy the text.')
    }
  }
  return (
    <div style={panel}>
      <div style={{ overflowX: 'auto' }}>
        <table aria-label={label} style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)' }}>
              {headers.map((h) => <th key={h} scope="col" style={cell}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]} style={{ borderTop: '1px solid var(--border)' }}>
                {r.map((v, i) => <td key={headers[i]} style={cell}>{v}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={row}>
        <button type="button" className="btn-secondary btn-sm" onClick={copy}>Copy as CSV</button>
        <span role="status" aria-live="polite" style={{ fontSize: 12, color: 'var(--text-muted)' }}>{copied}</span>
      </div>
      <details>
        <summary style={{ fontSize: 13, cursor: 'pointer' }}>Show CSV</summary>
        <pre className="font-mono" style={{ fontSize: 12, margin: '8px 0 0', whiteSpace: 'pre-wrap' }}>{csv}</pre>
      </details>
    </div>
  )
}

// ── Polarisation bench ──────────────────────────────────────────────────────

const SLOT_TYPES = [['none', 'Empty'], ['polariser', 'Polariser'], ['hwp', 'Half wave'], ['qwp', 'Quarter wave']]

function PolarisationBench() {
  const [source, setSource] = useState('H')
  const [slots, setSlots] = useState([{ type: 'polariser', angle: 0 }, { type: 'none', angle: 45 }, { type: 'none', angle: 90 }])
  const [seed, setSeed] = useState(1)
  const [table, setTable] = useState(null)
  const rail = slots.filter((s) => s.type !== 'none')
  const expected = P0 * transmitted(source, rail)
  const meter = reading(expected, seededRng(seed))

  // The polarisation that reaches the meter: unpolarised light stays
  // unpolarised until a polariser; after the first polariser it is linear.
  let pol = 'unpolarised'
  if (source === 'H') pol = describeText(describePolarisation(through(H, rail)))
  else {
    const first = rail.findIndex((s) => s.type === 'polariser')
    if (first >= 0) pol = expected < 1e-9 ? 'no light' : describeText(describePolarisation(through(linear(deg(rail[first].angle)), rail.slice(first + 1))))
  }

  const lastIndex = slots.map((s) => s.type !== 'none').lastIndexOf(true)
  const setSlot = (i, patch) => { setSlots(slots.map((s, j) => (j === i ? { ...s, ...patch } : s))); setTable(null) }

  const runSweep = () => {
    if (lastIndex < 0) return
    const xs = range(0, 180, 15)
    const f = (a) => P0 * transmitted(source, slots.map((s, j) => (j === lastIndex ? { ...s, angle: a } : s)).filter((s) => s.type !== 'none'))
    const data = sweep(xs, f, seed)
    const ys = data.map((r) => r.reading)
    const fit = fitCosine(xs, ys, slots[lastIndex].type === 'polariser' ? 2 : 4)
    setTable({ xs, ys, fit, k: slots[lastIndex].type === 'polariser' ? 2 : 4, slot: lastIndex + 1 })
  }

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <Choice label="Source" value={source} onChange={(v) => { setSource(v); setTable(null) }}
          options={[['H', 'Laser, horizontal'], ['unpolarised', 'Lamp, unpolarised']]} />
        {slots.map((s, i) => (
          <div key={i} style={{ ...panel, gap: 6, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
            <Choice label={`Slot ${i + 1}`} value={s.type} onChange={(t) => setSlot(i, { type: t })} options={SLOT_TYPES} />
            {s.type !== 'none' && (
              <Dial label={`Slot ${i + 1} angle`} value={s.angle} min={0} max={180} step={2.5} digits={1} unit="°"
                onChange={(a) => setSlot(i, { angle: a })} aria={`Slot ${i + 1} angle in degrees`} />
            )}
          </div>
        ))}
        <SeedRow seed={seed} setSeed={(f) => { setSeed(f); setTable(null) }} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <dl style={facts}>
          <Fact label="Expected power">{num(expected)} mW</Fact>
          <Fact label="Meter reading">{num(meter)} mW</Fact>
          <Fact label="Light at the meter">{pol}</Fact>
        </dl>
        <div style={row}>
          <button type="button" className="btn-primary btn-sm" onClick={runSweep} disabled={lastIndex < 0}>
            Sweep the last element, 0° to 180°
          </button>
        </div>
        {table && (
          <>
            <Plot xs={table.xs} ys={table.ys} xMax={180} xLabel={`slot ${table.slot} angle (°)`} yLabel="mW"
              fit={(x) => table.fit.offset + table.fit.amplitude * Math.cos(table.k * deg(x - table.fit.peak))}
              label={`Readings against the slot ${table.slot} angle, with a fitted curve: largest ${num(table.fit.max)} milliwatts at ${num(table.fit.peak, 1)} degrees.`} />
            <dl style={facts}>
              <Fact label="Fitted largest power">{num(table.fit.max)} mW</Fact>
              <Fact label="Fitted smallest power">{num(table.fit.min)} mW</Fact>
              <Fact label="Angle of the largest">{num(table.fit.peak, 1)}°</Fact>
            </dl>
            <ReadingsTable headers={['angle_deg', 'power_mW']} rows={table.xs.map((x, i) => [x, table.ys[i].toFixed(3)])} label="Polarisation sweep readings" />
          </>
        )}
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          Expected power is the Jones calculation for a 1.000 mW source. The meter adds 1% noise and a 2 µW floor, the same every time for one seed. The sweep fits a + b cos(k(θ − θmax)), with k = 2 for a polariser and 4 for a wave plate in front of a polariser.
        </p>
        <SettledReadout text={`Expected ${num(expected)} milliwatts, meter reads ${num(meter)}. Light at the meter: ${pol}.`} />
      </div>
    </>
  )
}

// ── Michelson bench ─────────────────────────────────────────────────────────

const VIS_STEPS = range(0, 50, 5)

// A sweep to 50 µm can measure a coherence length of tens of micrometres to a
// few millimetres; anything longer barely dims and is reported as a bound.
const lcText = (m) => {
  if (m == null) return '·'
  if (m > 1e-2) return 'longer than 1 cm'
  if (m >= 1e-4) return `${(m * 1e3).toFixed(2)} mm`
  return `${(m * 1e6).toFixed(1)} µm`
}

function MichelsonBench() {
  const [src, setSrc] = useState('hene')
  const [travel, setTravel] = useState(0)
  const [imbalance, setImbalance] = useState(0)
  const [seed, setSeed] = useState(1)
  const [table, setTable] = useState(null)
  const { lambda } = SOURCES[src]
  const Lc = sourceLc(src)
  const N = fringesFor(travel * 1e-6, lambda)
  const est = N > 0 ? wavelengthFromFringes(travel * 1e-6, N) * 1e9 : null
  const V = visibilityAt(imbalance * 1e-6, Lc)

  const runSweep = () => {
    const rng = seededRng(seed)
    const rows = VIS_STEPS.map((um) => {
      const v = visibilityAt(um * 1e-6, Lc)
      const max = reading((P0 * (1 + v)) / 2, rng)
      const min = reading((P0 * (1 - v)) / 2, rng)
      return { um, max, min, v: (max - min) / (max + min) }
    })
    const fitted = fitCoherence(rows.slice(1).map((r) => r.um * 1e-6), rows.slice(1).map((r) => r.v))
    setTable({ rows, fitted })
  }

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <Choice label="Source" value={src} onChange={(v) => { setSrc(v); setTable(null) }}
          options={Object.entries(SOURCES).map(([k, v]) => [k, v.label])} />
        <Dial label="Mirror travel d" value={travel} min={0} max={50} step={0.25} digits={2} unit=" µm" onChange={setTravel} aria="Mirror travel in micrometres" />
        <Dial label="Path difference Δ" value={imbalance} min={0} max={100} step={1} unit=" µm" onChange={setImbalance} aria="Path difference in micrometres" />
        <SeedRow seed={seed} setSeed={(f) => { setSeed(f); setTable(null) }} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <dl style={facts}>
          <Fact label="Fringes counted">{N}</Fact>
          <Fact label="Wavelength, 2d / N">{est == null ? '·' : `${est.toFixed(1)} nm`}</Fact>
          <Fact label="Visibility at Δ">{num(V)}</Fact>
          <Fact label="Coherence length (typical)">{Lc >= 0.01 ? `${(Lc * 100).toFixed(0)} cm` : Lc >= 1e-4 ? `${(Lc * 1e3).toFixed(2)} mm` : `${(Lc * 1e6).toFixed(1)} µm`}</Fact>
        </dl>
        <div style={row}>
          <button type="button" className="btn-primary btn-sm" onClick={runSweep}>Measure visibility at Δ = 0 to 50 µm</button>
        </div>
        {table && (
          <>
            <Plot xs={table.rows.map((r) => r.um)} ys={table.rows.map((r) => r.v)} xMax={50} xLabel="Δ (µm)" yLabel="visibility"
              fit={table.fitted ? (x) => Math.exp(-x / (table.fitted * 1e6)) : null}
              label={`Measured visibility against path difference, with a fitted coherence length of ${table.fitted == null ? 'none' : (table.fitted * 1e6).toFixed(1)} micrometres.`} />
            <dl style={facts}>
              <Fact label="Fitted coherence length">{lcText(table.fitted)}</Fact>
            </dl>
            <ReadingsTable headers={['delta_um', 'max_mW', 'min_mW', 'visibility']}
              rows={table.rows.map((r) => [r.um, r.max.toFixed(3), r.min.toFixed(3), r.v.toFixed(3)])} label="Visibility readings" />
          </>
        )}
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          Moving the mirror by d changes the path by 2d, so 2d/λ fringes pass; the count is the whole number. Visibility is (max − min)/(max + min) from two noisy readings, and the fit is V = exp(−Δ/Lc). Linewidths are typical values for each kind of source.
        </p>
        <SettledReadout text={`${SOURCES[src].label}: ${N} fringes over ${travel.toFixed(2)} micrometres; visibility ${num(V)} at ${imbalance} micrometres.`} />
      </div>
    </>
  )
}

// ── Mach-Zehnder bench ──────────────────────────────────────────────────────

const PHOTONS = [100, 1000, 10000]

function MachZehnderBench() {
  const [src, setSrc] = useState('hene')
  const [phi, setPhi] = useState(0)
  const [imbalance, setImbalance] = useState(0)
  const [beta, setBeta] = useState(0)
  const [seed, setSeed] = useState(1)
  const [photons, setPhotons] = useState(1000)
  const [table, setTable] = useState(null)
  const V = mzVisibility(imbalance * 1e-6, sourceLc(src), beta)
  const { a, b } = machZehnder(phi, V)
  const counts = photonCounts(photons, phi, V, seed)

  const runSweep = () => {
    const xs = range(0, 360, 30)
    const data = sweep(xs, (x) => P0 * machZehnder(x, V).a, seed)
    const ys = data.map((r) => r.reading)
    setTable({ xs, ys, fit: fitCosine(xs, ys, 1) })
  }
  const reset = (f) => (v) => { f(v); setTable(null) }

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={panel}>
        <Choice label="Source" value={src} onChange={reset(setSrc)} options={[['hene', 'HeNe laser'], ['led', 'Red LED']]} />
        <Dial label="Phase φ" value={phi} min={0} max={360} step={15} unit="°" onChange={setPhi} aria="Phase phi in degrees" />
        <Dial label="Arm imbalance" value={imbalance} min={0} max={40} step={1} unit=" µm" onChange={reset(setImbalance)} aria="Arm imbalance in micrometres" />
        <Dial label="Polarisation turn β" value={beta} min={0} max={90} step={15} unit="°" onChange={reset(setBeta)} aria="Polarisation turn beta in degrees" />
        <SeedRow seed={seed} setSeed={(f) => { setSeed(f); setTable(null) }} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <dl style={facts}>
          <Fact label="Port A">{num(a * P0)} mW</Fact>
          <Fact label="Port B">{num(b * P0)} mW</Fact>
          <Fact label="A + B">{num((a + b) * P0)} mW</Fact>
          <Fact label="Visibility">{num(V)}</Fact>
        </dl>
        <div style={row}>
          <button type="button" className="btn-primary btn-sm" onClick={runSweep}>Sweep the phase, 0° to 360°</button>
        </div>
        {table && (
          <>
            <Plot xs={table.xs} ys={table.ys} xMax={360} xLabel="φ (°)" yLabel="port A, mW"
              fit={(x) => table.fit.offset + table.fit.amplitude * Math.cos(deg(x - table.fit.peak))}
              label={`Port A readings against phase, fitted visibility ${num(table.fit.visibility)}.`} />
            <dl style={facts}>
              <Fact label="Fitted visibility">{num(table.fit.visibility)}</Fact>
              <Fact label="Fitted largest">{num(table.fit.max)} mW</Fact>
            </dl>
            <ReadingsTable headers={['phi_deg', 'portA_mW']} rows={table.xs.map((x, i) => [x, table.ys[i].toFixed(3)])} label="Phase sweep readings" />
          </>
        )}
      </div>

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <span className="section-eyebrow">Single photons</span>
        <Choice label="Photons sent" value={photons} onChange={setPhotons} options={PHOTONS.map((n) => [n, n.toLocaleString('en-US')])} />
        <dl style={facts}>
          <Fact label="Clicks at A">{counts.a}</Fact>
          <Fact label="Clicks at B">{counts.b}</Fact>
          <Fact label="Probability of A">{num(counts.pA)}</Fact>
        </dl>
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          Each photon clicks whole at one port, with the probability the bright-light formula gives. The phase is the fine phase between the arms; the arm imbalance changes only the visibility. Noise: 1% and a 2 µW floor, fixed by the seed.
        </p>
        <SettledReadout text={`Phase ${phi} degrees, visibility ${num(V)}: port A ${num(a * P0)} milliwatts; ${counts.a} of ${photons} photons at A.`} />
      </div>
    </>
  )
}

export default function OpticalBenchLab({ lesson }) {
  const [bench, setBench] = useState('polarisation')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then set up the bench and take the readings." />

      <Choice label="Bench" value={bench} onChange={setBench}
        options={[['polarisation', 'Polarisation'], ['michelson', 'Michelson'], ['mz', 'Mach-Zehnder']]} />

      {bench === 'polarisation' && <PolarisationBench />}
      {bench === 'michelson' && <MichelsonBench />}
      {bench === 'mz' && <MachZehnderBench />}
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Detector noise is {NOISE.rel * 100}% of the reading plus a {NOISE.floor * 1000} µW floor.
      </p>
    </div>
  )
}
