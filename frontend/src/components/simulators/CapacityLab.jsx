import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  CHANNELS, CHANNEL_IDS, capacities, dampingHolevo, DEPOLARIZING_CLONING_P, transmission, plob,
} from '../../lib/info/capacity.js'

/*
 * The capacity lab: the Quantum Channel Capacity lesson in one bench.
 *
 * Channels: pick depolarising, dephasing, erasure or amplitude damping and
 * its strength. The plot draws C (χ), Q and C_E against strength with the
 * chosen point marked, and the readouts say whether Q is exact or only the
 * hashing lower bound, and which code reaches χ.
 * Loss: a fibre of chosen length and attenuation, its transmission η, the
 * repeaterless bound −log₂(1 − η) per use and per second at 10⁹ uses a
 * second.
 *
 * Every number comes from lib/info/capacity.js.
 */

const USES_PER_SECOND = 1e9
const ATTENUATIONS = [0.2, 0.16]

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

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
/** 0.0145, or 1.44 × 10⁻⁴ below 0.001. */
function small(v) {
  if (v === 0) return '0'
  if (v >= 0.1) return v.toFixed(3)
  if (v >= 0.001) return v.toFixed(4)
  const e = Math.floor(Math.log10(v))
  const exp = String(e).replace('-', '⁻').replace(/\d/g, (d) => SUP[d])
  return `${(v / 10 ** e).toFixed(2)} × 10${exp}`
}

/** A count per second, with thousands separators. */
const perSecond = (v) => (v >= 10 ? Math.round(v).toLocaleString('en-US') : v.toFixed(3))

const maxOf = (id) => (id === 'dephasing' ? 0.5 : 1)

function qStatus(channel, p, exact) {
  if (!exact) return 'Lower bound (hashing)'
  const cut = channel === 'depolarizing' ? DEPOLARIZING_CLONING_P : 0.5
  if (channel !== 'dephasing' && p >= cut) return 'Exact: zero by no-cloning'
  return 'Exact'
}

function bestCode(channel, p) {
  if (capacities(channel, p).C < 1e-9) return 'none'
  if (channel === 'amp_damping') return `±${(dampingHolevo(p).theta * 180 / Math.PI).toFixed(1)}° from |0⟩`
  return '|0⟩ and |1⟩'
}

/* C_E, C and Q against strength, with the chosen strength marked. */
function CapacityPlot({ channel, p }) {
  const W = 320
  const H = 170
  const L = 30
  const R = 8
  const T = 8
  const B = 22
  const top = maxOf(channel)
  const sx = (x) => L + ((W - L - R) * x) / top
  const sy = (v) => H - B - ((H - T - B) * v) / 2.05
  const n = channel === 'amp_damping' ? 60 : 100
  const xs = Array.from({ length: n + 1 }, (_, i) => (top * i) / n)
  const rows = xs.map((x) => capacities(channel, x))
  const line = (k) => rows.map((r, i) => `${i ? 'L' : 'M'}${sx(xs[i]).toFixed(1)} ${sy(r[k]).toFixed(1)}`).join('')
  const here = capacities(channel, p)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '28rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label={`${CHANNELS[channel].label}: entanglement-assisted, classical and quantum capacity against strength, at ${p.toFixed(2)} ${here.CE.toFixed(3)}, ${here.C.toFixed(3)} and ${here.Q.toFixed(3)}.`}>
      <line x1={L} y1={sy(0)} x2={W - R} y2={sy(0)} stroke="var(--border-strong)" />
      <line x1={L} y1={T} x2={L} y2={sy(0)} stroke="var(--border-strong)" />
      {[0, 1, 2].map((v) => <text key={v} x={L - 4} y={sy(v) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{v}</text>)}
      {[0, top / 2, top].map((x) => <text key={x} x={sx(x)} y={H - 8} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{x}</text>)}
      <text x={W - R} y={H - 8} fontSize="9" textAnchor="end" fill="var(--text-secondary)">{CHANNELS[channel].symbol}</text>
      <line x1={sx(p)} y1={T} x2={sx(p)} y2={sy(0)} stroke="var(--border)" strokeDasharray="2 3" />
      <path d={line('CE')} fill="none" stroke="var(--text-primary)" strokeWidth="2" />
      <path d={line('C')} fill="none" stroke="var(--accent)" strokeWidth="2" />
      <path d={line('Q')} fill="none" stroke="var(--signal)" strokeWidth="2" strokeDasharray={channel === 'depolarizing' ? '4 3' : ''} />
      {['CE', 'C', 'Q'].map((k) => <circle key={k} cx={sx(p)} cy={sy(here[k])} r="3.5" fill="var(--signal)" />)}
    </svg>
  )
}

function ChannelBench() {
  const [channel, setChannel] = useState('erasure')
  const [p, setP] = useState(0.25)
  const r = capacities(channel, p)
  const pick = (id) => { setChannel(id); setP((v) => Math.min(v, maxOf(id))) }

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <span className="section-eyebrow">Channels</span>
      <div role="group" aria-label="Channel" style={row}>
        {CHANNEL_IDS.map((id) => (
          <button key={id} type="button" aria-pressed={channel === id} onClick={() => pick(id)} style={pill(channel === id)}>{CHANNELS[id].label}</button>
        ))}
      </div>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
        <span style={{ minWidth: 130 }}>Strength {CHANNELS[channel].symbol}</span>
        <input type="range" min={0} max={maxOf(channel)} step={0.05} value={p} onChange={(e) => setP(Number(e.target.value))}
          aria-label="Channel strength" aria-valuetext={p.toFixed(2)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
        <span className="font-mono" style={{ minWidth: 44, textAlign: 'right' }}>{p.toFixed(2)}</span>
      </label>
      <CapacityPlot channel={channel} p={p} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Black: CE, classical bits with shared entanglement. Blue: C, classical bits (χ, the product-state capacity). Cyan: Q, qubits; dashed for depolarising, where only the hashing lower bound is known. Dephasing is drawn to p = 0.5.
      </p>
      <dl style={facts}>
        <Fact label="C, bits per use">{r.C.toFixed(3)}</Fact>
        <Fact label="Q, qubits per use">{r.Q.toFixed(3)}</Fact>
        <Fact label="Assisted CE, bits per use">{r.CE.toFixed(3)}</Fact>
        <Fact label="Status of Q">{qStatus(channel, p, r.Qexact)}</Fact>
        <Fact label="Code that reaches C">{bestCode(channel, p)}</Fact>
      </dl>
      <SettledReadout text={`${CHANNELS[channel].label} at ${p.toFixed(2)}: C ${r.C.toFixed(3)}, Q ${r.Q.toFixed(3)}, assisted ${r.CE.toFixed(3)}.`} />
    </div>
  )
}

function LossBench() {
  const [km, setKm] = useState(100)
  const [db, setDb] = useState(0.2)
  const eta = transmission(km, db)
  const bound = km === 0 ? Infinity : plob(eta)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <span className="section-eyebrow">Loss in fibre</span>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
        <span style={{ minWidth: 130 }}>Length (km)</span>
        <input type="range" min={0} max={500} step={10} value={km} onChange={(e) => setKm(Number(e.target.value))}
          aria-label="Fibre length in kilometres" aria-valuetext={`${km} kilometres`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
        <span className="font-mono" style={{ minWidth: 44, textAlign: 'right' }}>{km}</span>
      </label>
      <div role="group" aria-label="Attenuation" style={row}>
        <span className="section-eyebrow" style={{ minWidth: 90 }}>dB per km</span>
        {ATTENUATIONS.map((a) => (
          <button key={a} type="button" aria-pressed={db === a} onClick={() => setDb(a)} style={pill(db === a)}>{a}</button>
        ))}
      </div>
      <dl style={facts}>
        <Fact label="Loss (dB)">{(db * km).toFixed(1)}</Fact>
        <Fact label="Transmission η">{small(eta)}</Fact>
        <Fact label="Bound per use">{km === 0 ? 'no bound' : small(bound)}</Fact>
        <Fact label="Bound per second">{km === 0 ? 'no bound' : perSecond(bound * USES_PER_SECOND)}</Fact>
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        The repeaterless bound −log₂(1 − η) on qubits, entangled pairs or secret bits, for a direct link with no station in the middle. Per second assumes 10⁹ uses a second.
      </p>
      <SettledReadout text={`${km} km at ${db} dB per km: transmission ${small(eta)}, bound ${km === 0 ? 'none' : small(bound)} per use.`} />
    </div>
  )
}

export default function CapacityLab({ lesson }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />
      <ChannelBench />
      <LossBench />
    </div>
  )
}
