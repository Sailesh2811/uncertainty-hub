import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import SlBars from '../chapters/figures/SlBars.jsx'
import {
  describe as describeState, thinned, stats, g2Of, afterLoss, dbBelowVacuum, rFromDb, VACUUM_VAR,
} from '../../lib/sensing/lightStates.js'

/*
 * The light states lab: the States of Light lesson on one bench.
 *
 * Choose a kind of light (Fock n, coherent |α|, thermal n̄, squeezed vacuum
 * in dB at an angle θ) and an efficiency η, the fraction of the light that
 * survives on its way to the detector. The lab shows the photon numbers
 * after the loss, their mean, variance and g2(0), the quadrature variances
 * after the loss, and the noise ellipse against the vacuum circle.
 *
 * Loss thins the photon numbers binomially (each photon survives with
 * probability η) and mixes vacuum into each quadrature, V → ηV + (1 − η)/2.
 * Every number comes from lib/sensing/lightStates.js.
 */

const KINDS = [['fock', 'Fock'], ['coherent', 'Coherent'], ['thermal', 'Thermal'], ['squeezed', 'Squeezed']]
const NMAX = 300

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
const num = (v, d = 3) => {
  if (v == null || !Number.isFinite(v)) return '·'
  if (Math.abs(v) < 0.5 * 10 ** -d) return (0).toFixed(d)
  return `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`
}

function Dial({ label, value, min, max, step, onChange, aria, digits = 0, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 150 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value.toFixed(digits)}${unit}`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 56, textAlign: 'right' }}>{num(value, digits)}{unit}</span>
    </label>
  )
}

/* The noise ellipse after loss, against the vacuum circle. */
function Ellipse({ centre, sdA, sdB, rotDeg }) {
  const W = 200
  const C = 100
  const S = 22
  return (
    <svg viewBox={`0 0 ${W} ${W}`} style={{ maxWidth: '14rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label={`Noise ellipse with standard deviations ${num(sdA, 2)} and ${num(sdB, 2)} around the centre ${num(centre.x, 2)}, ${num(centre.p, 2)}; the dashed circle is the vacuum.`}>
      <line x1={10} y1={C} x2={W - 10} y2={C} stroke="var(--border-strong)" />
      <line x1={C} y1={10} x2={C} y2={W - 10} stroke="var(--border-strong)" />
      <text x={W - 10} y={C + 11} fontSize="9" textAnchor="end" fill="var(--text-secondary)">x</text>
      <text x={C + 4} y={18} fontSize="9" fill="var(--text-secondary)">p</text>
      <circle cx={C} cy={C} r={Math.sqrt(VACUUM_VAR) * S} fill="none" stroke="var(--text-muted)" strokeDasharray="3 3" />
      <ellipse cx={C + centre.x * S} cy={C - centre.p * S} rx={Math.min(90, sdA * S)} ry={Math.min(90, sdB * S)}
        transform={`rotate(${-rotDeg} ${C + centre.x * S} ${C - centre.p * S})`}
        fill="var(--signal)" opacity="0.3" stroke="var(--signal)" strokeWidth="1.5" />
    </svg>
  )
}

export default function LightStatesLab({ lesson }) {
  const [kind, setKind] = useState('coherent')
  const [n, setN] = useState(4)
  const [alpha, setAlpha] = useState(2)
  const [nbar, setNbar] = useState(4)
  const [db, setDb] = useState(6)
  const [deg, setDeg] = useState(0)
  const [eta, setEta] = useState(1)

  const value = { fock: n, coherent: alpha, thermal: nbar, squeezed: db }[kind]
  const theta = (deg * Math.PI) / 180
  const s = useMemo(() => describeState(kind, value, { theta: kind === 'squeezed' ? theta : 0, nMax: NMAX }), [kind, value, theta])
  const dist = useMemo(() => thinned(s.dist, eta), [s, eta])
  const st = stats(dist)
  const g2 = g2Of(dist)
  const varX = afterLoss(s.varX, eta)
  const varP = afterLoss(s.varP, eta)

  // Principal axes after loss: for a squeezed state, the squeezed and the
  // anti-squeezed variances; for the others the noise is the same every way.
  const r = kind === 'squeezed' ? rFromDb(db) : 0
  const vMin = kind === 'squeezed' ? afterLoss(Math.exp(-2 * r) / 2, eta) : varX
  const vMax = kind === 'squeezed' ? afterLoss(Math.exp(2 * r) / 2, eta) : varX
  const centre = { x: s.centre.x * Math.sqrt(eta), p: s.centre.p * Math.sqrt(eta) }
  const quiet = dbBelowVacuum(vMin)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <div role="group" aria-label="Kind of light" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 90 }}>Light</span>
          {KINDS.map(([k, l]) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} style={pill(kind === k)}>{l}</button>
          ))}
        </div>
        {kind === 'fock' && <Dial label="Photons n" value={n} min={0} max={10} step={1} onChange={setN} aria="Photon number n" />}
        {kind === 'coherent' && <Dial label="|α|" value={alpha} min={0} max={4} step={0.5} onChange={setAlpha} aria="Size of alpha" digits={1} />}
        {kind === 'thermal' && <Dial label="Mean photons n̄" value={nbar} min={0} max={10} step={0.5} onChange={setNbar} aria="Mean thermal photon number" digits={1} />}
        {kind === 'squeezed' && (
          <>
            <Dial label="Squeezing (dB)" value={db} min={0} max={12} step={1} onChange={setDb} aria="Squeezing in decibels" />
            <Dial label="Squeeze angle θ" value={deg} min={0} max={180} step={15} onChange={setDeg} aria="Squeeze angle theta in degrees" unit="°" />
          </>
        )}
        <Dial label="Efficiency η" value={eta} min={0.1} max={1} step={0.05} onChange={setEta} aria="Efficiency eta" digits={2} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <SlBars dist={dist} nShow={20} maxRem={28} label={`Photon numbers after loss: mean ${num(st.mean)}, variance ${num(st.variance, 2)}.`} />
        <Ellipse centre={centre} sdA={Math.sqrt(vMin)} sdB={Math.sqrt(vMax)} rotDeg={kind === 'squeezed' ? deg : 0} />
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          Bars: photon numbers after the loss. Ellipse: the quadrature noise after the loss, one standard deviation, against the dashed vacuum circle. Positive dB means quieter than the vacuum.
        </p>
        <dl style={facts}>
          <Fact label="Mean photon number">{num(st.mean)}</Fact>
          <Fact label="Photon-number variance">{num(st.variance, 2)}</Fact>
          <Fact label="g2(0)">{g2 == null ? '·' : num(g2, 2)}</Fact>
          <Fact label="Var(x)">{num(varX)}</Fact>
          <Fact label="Var(p)">{num(varP)}</Fact>
          <Fact label="Quietest quadrature (dB)">{num(quiet, 2)}</Fact>
        </dl>
        <SettledReadout text={`${kind} light at efficiency ${num(eta, 2)}: mean ${num(st.mean)}, variance ${num(st.variance, 2)}, quietest quadrature ${num(quiet, 2)} decibels.`} />
      </div>
    </div>
  )
}
