import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import DensityGrid from '../chapters/figures/DensityGrid.jsx'
import {
  densityOf, schmidtPair, matAdd, matScale, partialTrace, partialTranspose, spectrum,
  vonNeumann, conditionalEntropy, mutualInformation, ketFromAngles, holevo, accessibleTwoPure,
  helstrom, classicalMutualInformation, seededRng, identity,
} from '../../lib/quantum/densityMatrix.js'

/*
 * The quantum entropy lab, in the two settings the chapter teaches.
 *
 *  - A pair: cos(θ/2)|00⟩ + sin(θ/2)|11⟩, mixed with white noise I/4 by q.
 *    The lab shows S(AB), S(A), S(B), S(A|B), I(A:B) and, from the
 *    channels chapter, the partial transpose test for entanglement. Noise
 *    makes S(A|B) positive at q ≈ 0.25 on Φ+, while the pair stays entangled
 *    until q = 2/3: a negative conditional entropy proves entanglement, a
 *    positive one does not disprove it.
 *  - Sending bits: Alice sends |0⟩ or a pure state an angle Δ away by a fair
 *    coin. The lab shows χ, the accessible information, and a played run of
 *    1,000 sends measured with the best guess, scored by the mutual
 *    information of the counts.
 *
 * Every number comes from lib/quantum/densityMatrix.js.
 */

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: '12px 0 0', fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const fmt = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

function Dial({ label, value, min, max, step, unit = '', onChange, aria }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 92 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value}${unit}`} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono">{typeof value === 'number' && step < 1 ? value.toFixed(2) : value}{unit}</span>
    </label>
  )
}

function Pair() {
  const [deg, setDeg] = useState(90)
  const [q, setQ] = useState(0)
  const pure = densityOf(schmidtPair((deg * Math.PI) / 180))
  const rho = matAdd(matScale(pure, 1 - q), matScale(identity(4), q / 4))
  const ptMin = Math.min(...spectrum(partialTranspose(rho, 'A')))
  const entangled = ptMin < -1e-9

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="θ" value={deg} min={0} max={180} step={1} unit="°" onChange={setDeg} aria="Entangling angle theta" />
        <Dial label="Noise q" value={q} min={0} max={1} step={0.01} onChange={setQ} aria="Noise fraction q" />
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          The pair is (1 − q) times cos(θ/2)|00⟩ + sin(θ/2)|11⟩ plus q times the fully mixed I/4. At θ = 90° and q = 0 it is Φ+.
        </p>
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, alignItems: 'start' }}>
        <DensityGrid rho={rho} title="The pair AB" compact />
        <dl style={{ ...facts, margin: 0 }}>
          <Fact label="S(AB)">{fmt(vonNeumann(rho))}</Fact>
          <Fact label="S(A)">{fmt(vonNeumann(partialTrace(rho, 'A')))}</Fact>
          <Fact label="S(B)">{fmt(vonNeumann(partialTrace(rho, 'B')))}</Fact>
          <Fact label="S(A|B)">{fmt(conditionalEntropy(rho))}</Fact>
          <Fact label="I(A:B)">{fmt(mutualInformation(rho))}</Fact>
          <Fact label="Entangled?">{entangled ? 'Yes' : 'No'}</Fact>
        </dl>
      </div>
      <SettledReadout
        text={`Theta ${deg} degrees, noise ${q.toFixed(2)}: conditional entropy ${fmt(conditionalEntropy(rho))} bits, ${entangled ? 'entangled' : 'not entangled'} by the partial transpose test.`}
      />
    </>
  )
}

function Send() {
  const [delta, setDelta] = useState(90)
  const [played, setPlayed] = useState(null)
  const [seed, setSeed] = useState(1)
  const rad = (delta * Math.PI) / 180
  const a = densityOf(ketFromAngles(0, 0))
  const b = densityOf(ketFromAngles(rad, 0))
  const chi = holevo([{ p: 0.5, rho: a }, { p: 0.5, rho: b }])
  const acc = accessibleTwoPure(Math.cos(rad / 2) ** 2)

  const play = () => {
    const best = helstrom(a, b)
    const n = best.axis && Math.hypot(best.axis.x, best.axis.z) > 1e-9 ? best.axis : { x: 0, y: 0, z: 1 }
    const plus = (r) => (1 + n.x * r.x + n.z * r.z) / 2
    const rs = [{ x: 0, z: 1 }, { x: Math.sin(rad), z: Math.cos(rad) }]
    const rng = seededRng(seed)
    const counts = [[0, 0], [0, 0]]
    for (let i = 0; i < 1000; i += 1) {
      const x = rng() < 0.5 ? 0 : 1
      const y = rng() < plus(rs[x]) ? 0 : 1
      counts[x][y] += 1
    }
    const prior = counts.map((c) => (c[0] + c[1]) / 1000)
    const table = counts.map((c) => {
      const t = c[0] + c[1] || 1
      return [c[0] / t, c[1] / t]
    })
    setPlayed({ delta, info: classicalMutualInformation(prior, table) })
    setSeed((s) => s + 1)
  }

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="Angle Δ" value={delta} min={0} max={180} step={1} unit="°" onChange={setDelta} aria="Angle between the two states" />
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          Alice sends |0⟩ or a pure state an angle Δ away on the Bloch circle, by a fair coin. Bob measures with Helstrom's best guess from the Telling States Apart lesson.
        </p>
      </div>
      <div className="soft-panel p-4 md:p-5">
        <dl style={{ ...facts, margin: 0 }}>
          <Fact label="Bits of choice">1.000</Fact>
          <Fact label="Holevo χ">{fmt(chi)}</Fact>
          <Fact label="Best measurement learns">{fmt(acc)}</Fact>
          <Fact label="Learned in 1,000 sends">{played && played.delta === delta ? fmt(played.info) : 'not yet'}</Fact>
        </dl>
        <button type="button" className="btn-secondary btn-sm" style={{ marginTop: 12 }} onClick={play}>Send 1,000 times</button>
        <SettledReadout text={`States ${delta} degrees apart: Holevo quantity ${fmt(chi)} bits, the best measurement learns ${fmt(acc)} bits.`} />
      </div>
    </>
  )
}

const MODES = [
  { key: 'pair', label: 'A pair: entropy and noise' },
  { key: 'send', label: 'Sending bits through a qubit' },
]

const INTRO = {
  pair: 'Set the entanglement of a pure pair with θ, then mix in white noise with q. The lab shows the entropy of the pair and of each half, the conditional entropy, and whether the pair is still entangled.',
  send: 'Alice encodes one bit into a qubit by choosing between two pure states. Compare the Holevo ceiling with what the best measurement learns, then send 1,000 times and estimate it from the counts.',
}

export default function EntropyLab({ lesson }) {
  const [mode, setMode] = useState('pair')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Each experiment names the mode it uses. Read the entropies after every change." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Mode" style={row}>
          {MODES.map((m) => (
            <button key={m.key} type="button" aria-pressed={mode === m.key} onClick={() => setMode(m.key)} style={pill(mode === m.key)}>
              {m.label}
            </button>
          ))}
        </div>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>{INTRO[mode]}</p>
      </div>

      {mode === 'pair' ? <Pair /> : <Send />}
    </div>
  )
}

