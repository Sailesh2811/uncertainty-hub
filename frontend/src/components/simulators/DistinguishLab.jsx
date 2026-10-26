import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import BlochDisc from '../chapters/figures/BlochDisc.jsx'
import DistStatePicker from '../chapters/figures/DistStatePicker.jsx'
import { QC_CHANNELS, channelLabel } from '../chapters/figures/quantumChannels.js'
import { rhoOfState, axisAt, stateName } from '../chapters/figures/distanceMeasures.js'
import {
  krausOf, applyKraus, blochOf, helstrom, successForAxis, fidelity, traceDistance, seededRng,
} from '../../lib/quantum/densityMatrix.js'

/*
 * The distance measures lab: the guessing game of the chapter, played.
 *
 * Choose ρ and σ, optionally send both through the same channel, and choose
 * a rule: the best (Helstrom) axis or your own axis α. Playing 1,000 rounds
 * draws ρ or σ with probability one half each round, samples the outcome of
 * the measurement from the state's Bloch vector and scores the guess. The
 * readouts give D, F and the predicted win rate, so the count can be checked
 * against ½(1 + D).
 *
 * Every number comes from lib/quantum/densityMatrix.js.
 */

const CHANNEL_CHOICES = [{ id: 'none', label: 'No noise' }, ...QC_CHANNELS]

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

export default function DistinguishLab({ lesson }) {
  const [a, setA] = useState({ theta: 0, len: 1 })
  const [b, setB] = useState({ theta: 90, len: 1 })
  const [channel, setChannel] = useState('none')
  const [p, setP] = useState(0.3)
  const [rule, setRule] = useState('mine')
  const [alpha, setAlpha] = useState(0)
  const [played, setPlayed] = useState(null)
  const [seed, setSeed] = useState(1)

  const noisy = (rho) => (channel === 'none' ? rho : applyKraus(rho, krausOf(channel, p)))
  const rho = noisy(rhoOfState(a))
  const sigma = noisy(rhoOfState(b))
  const best = helstrom(rho, sigma)
  const bestAxis = best.axis && Math.hypot(best.axis.x, best.axis.y, best.axis.z) > 1e-9 ? best.axis : { x: 0, y: 0, z: 1 }
  const axis = rule === 'best' ? bestAxis : axisAt(alpha)
  const predicted = successForAxis(rho, sigma, axis)
  const D = traceDistance(rho, sigma)
  const F = fidelity(rho, sigma)
  const r = blochOf(rho)
  const s = blochOf(sigma)
  const key = JSON.stringify([a, b, channel, p, rule, alpha])

  const play = () => {
    const rng = seededRng(seed)
    const plus = (v) => (1 + axis.x * v.x + axis.y * v.y + axis.z * v.z) / 2
    let wins = 0
    for (let i = 0; i < 1000; i += 1) {
      const sentRho = rng() < 0.5
      const gotPlus = rng() < plus(sentRho ? r : s)
      if (gotPlus === sentRho) wins += 1
    }
    setPlayed({ key, wins })
    setSeed((x) => x + 1)
  }

  const fresh = played && played.key === key

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Change one setting at a time. Predict the win rate from D before you play." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="section-eyebrow">The two states</span>
        <DistStatePicker name="ρ" value={a} onChange={setA} />
        <DistStatePicker name="σ" value={b} onChange={setB} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Noise on both states" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Noise</span>
          {CHANNEL_CHOICES.map((c) => (
            <button key={c.id} type="button" aria-pressed={channel === c.id} onClick={() => setChannel(c.id)} style={pill(channel === c.id)}>
              {c.label}
            </button>
          ))}
        </div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
          <span style={{ minWidth: 92 }}>Strength p</span>
          <input type="range" min="0" max="1" step="0.01" value={p} disabled={channel === 'none'}
            onChange={(e) => setP(Number(e.target.value))}
            aria-label="Noise strength p" aria-valuetext={p.toFixed(2)} style={{ flex: 1, accentColor: 'var(--accent)' }} />
          <span className="font-mono">{p.toFixed(2)}</span>
        </label>
        <div role="group" aria-label="Guessing rule" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Rule</span>
          <button type="button" aria-pressed={rule === 'mine'} onClick={() => setRule('mine')} style={pill(rule === 'mine')}>My axis α</button>
          <button type="button" aria-pressed={rule === 'best'} onClick={() => setRule('best')} style={pill(rule === 'best')}>Best axis</button>
        </div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
          <span style={{ minWidth: 92 }}>Axis α</span>
          <input type="range" min="0" max="355" step="5" value={alpha} disabled={rule === 'best'}
            onChange={(e) => setAlpha(Number(e.target.value))}
            aria-label="My axis alpha" aria-valuetext={`${alpha} degrees`} style={{ flex: 1, accentColor: 'var(--accent)' }} />
          <span className="font-mono">{alpha}°</span>
        </label>
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, alignItems: 'start' }}>
        <BlochDisc
          label="The two states after the noise, with the measurement axis"
          points={[{ r, label: 'ρ' }, { r: s, label: 'σ', hollow: true }]}
          axes={[{ n: axis, label: rule === 'best' ? 'best' : 'α', strong: rule === 'best' }]}
        />
        <div>
          <dl style={{ ...facts, margin: 0 }}>
            <Fact label="Trace distance D">{D.toFixed(3)}</Fact>
            <Fact label="Fidelity F">{F.toFixed(3)}</Fact>
            <Fact label="Best win rate">{best.success.toFixed(3)}</Fact>
            <Fact label="This rule's win rate">{predicted.toFixed(3)}</Fact>
            <Fact label="Wins in 1,000 rounds">{fresh ? `${played.wins}` : 'not yet'}</Fact>
          </dl>
          <button type="button" className="btn-secondary btn-sm" style={{ marginTop: 12 }} onClick={play}>Play 1,000 rounds</button>
        </div>
      </div>

      <SettledReadout
        text={`${stateName(a)} against ${stateName(b)}${channel === 'none' ? '' : `, both through ${channelLabel(channel)} at ${p.toFixed(2)}`}: trace distance ${D.toFixed(3)}, fidelity ${F.toFixed(3)}, this rule wins ${predicted.toFixed(3)} of the time.`}
      />
    </div>
  )
}
