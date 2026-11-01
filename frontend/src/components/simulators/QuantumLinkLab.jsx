import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  channelEta, plob, decoyBb84, twinField,
  groundLink, GROUND_LINK, SKY, FILTERS, backgroundPerGate, signalPerGate, qberWith, QBER_LIMIT,
  satelliteBudget, uplinkPenalty,
} from '../../lib/qcomm/links.js'
import { num, sci, db, pct, rateText, metres } from '../chapters/figures/qlShared.js'

/*
 * The quantum link lab: Fibre, Free Space and Satellite Links on three
 * benches.
 *
 * Fibre: length from 50 to 700 km; transmittance, the PLOB bound, decoy
 * BB84 at its best μ and its share of the bound, and the twin-field model
 * and its ratio to the bound.
 *
 * Free space: range and turbulence for a 1550 nm, 5 cm waist beam into a
 * 10 cm radius telescope; then sky, wavelength and filtering for a 0.6 m
 * radius telescope with μ = 0.5 through a chosen link loss; background and
 * signal per gate, QBER and whether a key survives.
 *
 * Satellite: elevation and direction for the illustrative 500 km satellite;
 * slant range, Fried parameter, beam radius, geometric and air loss, the
 * total, fibre of the same length, and the uplink penalty split in two.
 *
 * Every number comes from lib/qcomm/links.js.
 */

const MODES = [['fibre', 'Fibre'], ['free', 'Free space'], ['sat', 'Satellite']]
const RANGES = [[10, '10 km'], [50, '50 km'], [144, '144 km']]
const TURB = [['none', 'Still air'], [0.05, 'r0 = 5 cm'], [0.02, 'r0 = 2 cm']]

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
      <span className="font-mono" style={{ minWidth: 60, textAlign: 'right' }}>{show(value)}</span>
    </label>
  )
}

function FibreBench() {
  const [L, setL] = useState(200)
  const eta = channelEta(L)
  const bound = plob(eta)
  const d = decoyBb84(L)
  const t = twinField(L)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Slider label="Fibre length" value={L} min={50} max={700} step={25} onChange={setL} show={(v) => `${v} km`} />
      <dl style={facts}>
        <Fact id="eta" label="Transmittance η">{sci(eta, 2)}</Fact>
        <Fact id="plob" label="PLOB bound (bits per pulse)">{sci(bound, 2)}</Fact>
        <Fact id="decoy" label="Decoy BB84 (bits per pulse)">{rateText(d.rate)}</Fact>
        <Fact id="mu" label="Best μ for decoy BB84">{d.rate > 0 ? num(d.mu, 2) : 'none'}</Fact>
        <Fact id="share" label="Decoy BB84 share of PLOB">{d.rate > 0 ? pct(d.rate / bound) : 'no key'}</Fact>
        <Fact id="tf" label="Twin field (bits per pulse)">{rateText(t.rate)}</Fact>
        <Fact id="tfratio" label="Twin field over PLOB">{t.rate > 0 ? num(t.rate / bound, 2) : 'no key'}</Fact>
      </dl>
      <SettledReadout text={`${L} km: decoy BB84 ${rateText(d.rate)}, twin field ${rateText(t.rate)}, bound ${sci(bound, 2)} bits per pulse.`} />
    </div>
  )
}

function FreeSpaceBench() {
  const [L, setL] = useState(10)
  const [turb, setTurb] = useState('none')
  const [sky, setSky] = useState('night')
  const [nm, setNm] = useState(850)
  const [filt, setFilt] = useState('wide')
  const [loss, setLoss] = useState(15)
  const g = groundLink({ ...GROUND_LINK, rangeKm: L, r0: turb === 'none' ? null : turb })
  const B = backgroundPerGate({ radiance: SKY[sky][nm], nm, rRx: 0.6, ...FILTERS[filt] })
  const S = signalPerGate(0.5, loss)
  const E = qberWith(S, B)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>A 1550 nm beam, 5 cm waist, into a 10 cm radius telescope, with 0.1 dB/km of air.</p>
      <Choice label="Range" options={RANGES} value={L} onChange={setL} />
      <Choice label="Turbulence" options={TURB} value={turb} onChange={setTurb} />
      <dl style={facts}>
        <Fact id="w" label="Beam radius at the telescope">{metres(g.w)}</Fact>
        <Fact id="geo" label="Geometric loss">{db(g.geometricDb)}</Fact>
        <Fact id="total" label="With air">{db(g.totalDb)}</Fact>
      </dl>
      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>Sky light into a 0.6 m radius telescope; signal μ = 0.5 through the link loss, misalignment 1%.</p>
      <Choice label="Sky" options={[['day', 'Day'], ['night', 'Night']]} value={sky} onChange={setSky} />
      <Choice label="Wavelength" options={[[850, '850 nm'], [1550, '1550 nm']]} value={nm} onChange={setNm} />
      <Choice label="Filtering" options={Object.entries(FILTERS).map(([k, v]) => [k, v.name])} value={filt} onChange={setFilt} />
      <Slider label="Link loss" value={loss} min={5} max={40} step={5} onChange={setLoss} show={(v) => `${v} dB`} />
      <dl style={facts}>
        <Fact id="bg" label="Background per gate">{sci(B, 2)}</Fact>
        <Fact id="sig" label="Signal per gate">{sci(S, 2)}</Fact>
        <Fact id="qber" label="QBER">{pct(E)}</Fact>
        <Fact id="key" label="Key">{E < QBER_LIMIT ? 'survives' : 'none'}</Fact>
      </dl>
      <SettledReadout text={`${L} km: ${db(g.totalDb)}. ${sky}, ${nm} nm: QBER ${pct(E)}.`} />
    </div>
  )
}

function SatelliteBench() {
  const [e, setE] = useState(90)
  const [dir, setDir] = useState('down')
  const b = satelliteBudget(e, dir)
  const p = uplinkPenalty(e)
  const fibreDb = -10 * Math.log10(channelEta(b.d))
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>A 500 km orbit, 850 nm, 5 µrad beam; 0.6 m radius ground telescope, 0.15 m radius satellite telescope.</p>
      <Slider label="Elevation" value={e} min={10} max={90} step={5} onChange={setE} show={(v) => `${v}°`} />
      <Choice label="Direction" options={[['down', 'Downlink'], ['up', 'Uplink']]} value={dir} onChange={setDir} />
      <dl style={facts}>
        <Fact id="d" label="Slant range">{Math.round(b.d)} km</Fact>
        <Fact id="r0" label="Fried parameter r0">{num(b.r0 * 100, 1)} cm</Fact>
        <Fact id="beam" label="Beam radius on arrival">{metres(b.w)}</Fact>
        <Fact id="geo" label="Geometric loss">{db(b.geometricDb)}</Fact>
        <Fact id="air" label="Air loss">{db(b.atmosphereDb)}</Fact>
        <Fact id="total" label="Total">{db(b.totalDb)}</Fact>
        <Fact id="fibre" label="Fibre of the same length">{Math.round(fibreDb)} dB</Fact>
        <Fact id="aperture" label="Uplink extra: telescope">{db(p.apertureDb)}</Fact>
        <Fact id="turb" label="Uplink extra: turbulence">{db(p.turbulenceDb)}</Fact>
      </dl>
      <SettledReadout text={`${e} degrees, ${dir === 'up' ? 'uplink' : 'downlink'}: ${Math.round(b.d)} km, ${db(b.totalDb)}.`} />
    </div>
  )
}

export default function QuantumLinkLab({ lesson }) {
  const [mode, setMode] = useState('fibre')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'fibre' && <FibreBench />}
      {mode === 'free' && <FreeSpaceBench />}
      {mode === 'sat' && <SatelliteBench />}
    </div>
  )
}
