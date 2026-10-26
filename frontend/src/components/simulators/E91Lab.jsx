import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { lossyCorrelator } from '../../lib/quantum/bellInequality.js'
import { seededRng } from '../../lib/quantum/densityMatrix.js'
import {
  noisyBell, expectedE91, diRate, bb84Rate, playE91, CHSH_ANGLES,
} from '../../lib/quantum/e91.js'

/*
 * The E91 lab: a device-independent key from S and Q.
 *
 * Dials: the visibility v of the shared pair (v·Φ+ + (1 − v)·I/4), the
 * detector efficiency η on both sides (a silent detector answers +1), and
 * the four CHSH test angles, with a reset to 0°, 90°, 45°, −45°. Key rounds
 * are always Alice 0°, Bob 0°. The lab shows the four test correlators, S,
 * the key error Q, the device-independent rate of Acín et al. (2007) and
 * BB84's 1 − 2h(Q) for comparison. "Play" runs a seeded batch of E91 rounds
 * (Alice 0° or 90°, Bob 0°, b0 or b1, each at random), splits them into key,
 * test and discarded rounds, and estimates S and Q from the counts.
 *
 * Every number comes from lib/quantum/e91.js.
 */

const ROUNDS = 10000

const ANGLES = [
  { k: 'a0', label: 'Alice a0' },
  { k: 'a1', label: 'Alice a1' },
  { k: 'b0', label: 'Bob b0' },
  { k: 'b1', label: 'Bob b1' },
]

const Fact = ({ label, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const fmt = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`
const pct = (q) => `${(100 * q).toFixed(2)}%`

function Dial({ label, value, min, max, step, onChange, aria, unit = '', digits = 2 }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 110 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value}${unit}`} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 44, textAlign: 'right' }}>{step < 1 ? value.toFixed(digits) : value}{unit}</span>
    </label>
  )
}

export default function E91Lab({ lesson }) {
  const [v, setV] = useState(1)
  const [eta, setEta] = useState(1)
  const [ang, setAng] = useState({ ...CHSH_ANGLES })
  const [played, setPlayed] = useState(null)
  const [seed, setSeed] = useState(2)

  const rho = noisyBell(v)
  const { S, Q } = expectedE91(rho, ang, eta)
  const di = diRate(S, Q)
  const bb = bb84Rate(Q)
  const key = JSON.stringify([v, eta, ang])
  const rows = [
    { k: 'E(a0, b0)', v: lossyCorrelator(rho, ang.a0, ang.b0, eta) },
    { k: 'E(a0, b1)', v: lossyCorrelator(rho, ang.a0, ang.b1, eta) },
    { k: 'E(a1, b0)', v: lossyCorrelator(rho, ang.a1, ang.b0, eta) },
    { k: 'E(a1, b1)', v: lossyCorrelator(rho, ang.a1, ang.b1, eta) },
  ]

  const play = () => {
    const r = playE91(rho, { angles: ang, eta, rounds: ROUNDS, rng: seededRng(seed) })
    setPlayed({ ...r, stamp: key })
    setSeed((s) => s + 1)
  }
  const fresh = played && played.stamp === key

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the two rates before you change a dial, then read them." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="Visibility v" value={v} min={0.5} max={1} step={0.01} onChange={setV} aria="Visibility v" />
        <Dial label="Detector η" value={eta} min={0.7} max={1} step={0.01} onChange={setEta} aria="Detector efficiency eta" />
        {ANGLES.map(({ k, label }) => (
          <Dial key={k} label={label} value={ang[k]} min={-180} max={180} step={5} unit="°"
            onChange={(x) => setAng((prev) => ({ ...prev, [k]: x }))} aria={`${label} angle`} />
        ))}
        <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }}
          onClick={() => setAng({ ...CHSH_ANGLES })}>
          Set 0°, 90°, 45°, −45°
        </button>
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>Key rounds always use Alice 0° and Bob 0°.</p>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          {rows.map((r) => <Fact key={r.k} label={r.k}>{fmt(r.v)}</Fact>)}
          <Fact label="S">{fmt(S)}</Fact>
          <Fact label="Key error Q">{pct(Q)}</Fact>
          <Fact label="DI rate">{di.toFixed(3)}</Fact>
          <Fact label="BB84 rate">{bb.toFixed(3)}</Fact>
        </dl>
        <SettledReadout text={`Visibility ${v.toFixed(2)}, detectors ${eta.toFixed(2)}: S ${fmt(S)}, Q ${pct(Q)}, device-independent rate ${di.toFixed(3)}, BB84 rate ${bb.toFixed(3)}.`} />
      </div>

      <div className="soft-panel p-4 md:p-5">
        <button type="button" className="btn-secondary btn-sm" onClick={play}>Play 10,000 rounds</button>
        <dl style={{ ...facts, marginTop: 12 }}>
          <Fact label="Key rounds">{fresh ? played.key : 'not yet'}</Fact>
          <Fact label="Test rounds">{fresh ? played.testCount : 'not yet'}</Fact>
          <Fact label="Discarded">{fresh ? played.discarded : 'not yet'}</Fact>
          <Fact label="Estimated S">{fresh ? fmt(played.S) : 'not yet'}</Fact>
          <Fact label="Estimated Q">{fresh ? pct(played.Q) : 'not yet'}</Fact>
          <Fact label="Estimated DI rate">{fresh ? played.rate.toFixed(3) : 'not yet'}</Fact>
        </dl>
        {fresh && (
          <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
            Estimates from counts scatter around the exact values above; a few thousand test rounds pin S only to a few hundredths.
          </p>
        )}
      </div>
    </div>
  )
}
