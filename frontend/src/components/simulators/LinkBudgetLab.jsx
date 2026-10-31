import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  powerBudget, maxSpan, LINK_80, channelsIn, gridChannel, spacingNm, bandOf, freeSpaceLink, fibreLoss,
} from '../../lib/comm/links.js'
import { num, dbm, db, metres, microrad } from '../chapters/figures/olShared.js'

/*
 * The link budget lab: Optical Links on three benches.
 *
 * Fibre budget: launch power, span length, wavelength (1310 nm at a typical
 * 0.35 dB/km or 1550 nm at 0.2 dB/km) and receiver (PIN at −18 dBm or APD at
 * −24 dBm). Two 0.5 dB connectors, a 0.1 dB splice every 5 km and a required
 * margin of 3 dB are fixed. Read every loss, the received power, the margin,
 * whether the link closes and the longest span that would.
 *
 * Grid: the ITU-T G.694.1 grid at 100, 50 or 12.5 GHz. Choose a channel n
 * inside the C band and read its frequency, wavelength and band, the number
 * of channels the C band holds and the spacing in nm.
 *
 * Free space: wavelength, beam waist, receiver radius, range and air loss.
 * Read the divergence, the beam radius at the receiver, the caught fraction,
 * each loss, and the same distance of fibre at 0.2 dB/km beside it.
 *
 * Every number comes from lib/comm/links.js.
 */

const MODES = [['fibre', 'Fibre budget'], ['grid', 'Grid'], ['space', 'Free space']]
const WAVES = [[1550, '1550 nm, 0.2 dB/km'], [1310, '1310 nm, 0.35 dB/km']]
const ALPHA = { 1550: 0.2, 1310: 0.35 }
const RECEIVERS = [[-24, 'APD, −24 dBm'], [-18, 'PIN, −18 dBm']]
const SPACINGS = [[100, '100 GHz'], [50, '50 GHz'], [12.5, '12.5 GHz']]
const FS_WAVES = [[1550, '1550 nm'], [850, '850 nm']]
const WAISTS = [[0.025, '2.5 cm'], [0.05, '5 cm'], [0.1, '10 cm']]
const APERTURES = [[0.05, '5 cm'], [0.1, '10 cm'], [0.2, '20 cm']]
const AIRS = [[0, 'None'], [0.2, '0.2 dB/km'], [1, '1 dB/km']]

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

function Slider({ label, value, min, max, step, onChange, show }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 96 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={show(value)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 64, textAlign: 'right' }}>{show(value)}</span>
    </label>
  )
}

/** The verdict of a budget in words. */
function verdictOf(b) {
  return b.closes ? `closes, ${num(b.spare, 1)} dB to spare` : `short of the 3 dB margin by ${num(-b.spare, 1)} dB`
}

function FibreBench() {
  const [tx, setTx] = useState(0)
  const [len, setLen] = useState(80)
  const [wave, setWave] = useState(1550)
  const [sens, setSens] = useState(-24)
  const link = { ...LINK_80, txDbm: tx, lengthKm: len, alpha: ALPHA[wave], sensitivityDbm: sens }
  const b = powerBudget(link)
  const longest = maxSpan(link)
  const fibre = b.items.find((i) => i.key === 'fibre').db
  const conn = b.items.find((i) => i.key === 'connectors').db
  const spl = b.items.find((i) => i.key === 'splices').db

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Wavelength" options={WAVES} value={wave} onChange={setWave} />
      <Choice label="Receiver" options={RECEIVERS} value={sens} onChange={setSens} />
      <Slider label="Launch" value={tx} min={-5} max={10} step={1} onChange={setTx} show={(v) => dbm(v, 0)} />
      <Slider label="Span" value={len} min={5} max={150} step={5} onChange={setLen} show={(v) => `${v} km`} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Fixed: two 0.5 dB connectors, a 0.1 dB splice every 5 km, a required margin of 3 dB. Typical values, not one product.
      </p>
      <dl style={facts}>
        <Fact id="fibre" label="Fibre loss">{db(fibre)}</Fact>
        <Fact id="splices" label="Splices">{`${b.splices}, ${db(spl)}`}</Fact>
        <Fact id="connectors" label="Connectors">{db(conn)}</Fact>
        <Fact id="total" label="Total loss">{db(b.totalLoss)}</Fact>
        <Fact id="rx" label="Received">{dbm(b.rxDbm)}</Fact>
        <Fact id="margin" label="Margin">{db(b.margin)}</Fact>
        <Fact id="verdict" label="Verdict">{verdictOf(b)}</Fact>
        <Fact id="longest" label="Longest span">{`${num(longest, 1)} km`}</Fact>
      </dl>
      <SettledReadout text={`${len} kilometres at ${wave} nanometres: received ${num(b.rxDbm, 1)} dBm, margin ${num(b.margin, 1)} dB, ${verdictOf(b)}.`} />
    </div>
  )
}

function GridBench() {
  const [spacing, setSpacing] = useState(100)
  const [n, setN] = useState(0)
  const chans = channelsIn(1530, 1565, spacing)
  const nMin = chans[0].n
  const nMax = chans[chans.length - 1].n
  const nn = Math.min(nMax, Math.max(nMin, n))
  const ch = gridChannel(nn, spacing)
  const band = bandOf(ch.nm)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Spacing" options={SPACINGS} value={spacing} onChange={setSpacing} />
      <Slider label="Channel n" value={nn} min={nMin} max={nMax} step={1} onChange={setN} show={(v) => String(v)} />
      <dl style={facts}>
        <Fact id="freq" label="Frequency">{`${num(ch.THz, 4)} THz`}</Fact>
        <Fact id="wavelength" label="Wavelength">{`${num(ch.nm, 2)} nm`}</Fact>
        <Fact id="band" label="Band">{band ? band.key : 'none'}</Fact>
        <Fact id="count" label="Channels in the C band">{chans.length}</Fact>
        <Fact id="spacingnm" label="Spacing near 1550 nm">{`${num(spacingNm(spacing, 1550), 3)} nm`}</Fact>
      </dl>
      <SettledReadout text={`Channel ${nn} at ${spacing} gigahertz: ${num(ch.THz, 4)} terahertz, ${num(ch.nm, 2)} nanometres.`} />
    </div>
  )
}

function SpaceBench() {
  const [wave, setWave] = useState(1550)
  const [w0, setW0] = useState(0.05)
  const [r, setR] = useState(0.05)
  const [range, setRange] = useState(10)
  const [air, setAir] = useState(0.2)
  const fs = freeSpaceLink({ w0, rRx: r, nm: wave, rangeKm: range, atmDbPerKm: air })
  const fib = fibreLoss(range)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Wavelength" options={FS_WAVES} value={wave} onChange={setWave} />
      <Choice label="Beam waist" options={WAISTS} value={w0} onChange={setW0} />
      <Choice label="Receiver" options={APERTURES} value={r} onChange={setR} />
      <Choice label="Air loss" options={AIRS} value={air} onChange={setAir} />
      <Slider label="Range" value={range} min={1} max={200} step={1} onChange={setRange} show={(v) => `${v} km`} />
      <dl style={facts}>
        <Fact id="theta" label="Divergence θ">{microrad(fs.theta)}</Fact>
        <Fact id="radius" label="Beam radius at receiver">{metres(fs.w)}</Fact>
        <Fact id="caught" label="Caught fraction">{num(fs.eta, 3)}</Fact>
        <Fact id="geometric" label="Geometric loss">{db(fs.geometricDb)}</Fact>
        <Fact id="air" label="Air loss">{db(fs.atmosphereDb)}</Fact>
        <Fact id="total" label="Free space total">{db(fs.totalDb)}</Fact>
        <Fact id="fibreloss" label="Fibre, same length">{db(fib)}</Fact>
        <Fact id="lower" label="Lower loss">{fs.totalDb < fib ? 'free space' : 'fibre'}</Fact>
      </dl>
      <SettledReadout text={`${range} kilometres in free space: ${num(fs.totalDb, 1)} dB, against ${num(fib, 1)} dB of fibre.`} />
    </div>
  )
}

export default function LinkBudgetLab({ lesson }) {
  const [mode, setMode] = useState('fibre')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number on the bench." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'fibre' && <FibreBench />}
      {mode === 'grid' && <GridBench />}
      {mode === 'space' && <SpaceBench />}
    </div>
  )
}
