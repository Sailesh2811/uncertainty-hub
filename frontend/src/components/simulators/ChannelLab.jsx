import { useState } from 'react'
import BlochSphere from '../BlochSphere'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import DensityGrid from '../chapters/figures/DensityGrid.jsx'
import { QC_CHANNELS, channelLabel, prettyKet, fmtVec } from '../chapters/figures/quantumChannels.js'
import {
  KETS, PAIRS, densityOf, rhoFromBloch, krausOf, applyKraus, blochOf, blochLength, purity,
  choi, partialTranspose, spectrum,
} from '../../lib/quantum/densityMatrix.js'

/*
 * The quantum channels lab, in the two settings the chapter teaches.
 *
 *  - One qubit: a start state, then up to two channels in a row, each with
 *    its own strength. The lab shows ρ after each step, the purity and the
 *    output on the Bloch sphere.
 *  - Half of a pair: a map applied to qubit A of Φ+, with the four
 *    eigenvalues of the result. Every channel keeps them at zero or more; the
 *    transpose does not.
 *
 * Every number comes from lib/quantum/densityMatrix.js, the module the
 * chapter's figures use.
 */

const STARTS = [
  { id: '|0>', label: '|0⟩', rho: () => densityOf(KETS['|0>']) },
  { id: '|1>', label: '|1⟩', rho: () => densityOf(KETS['|1>']) },
  { id: '|+>', label: '|+⟩', rho: () => densityOf(KETS['|+>']) },
  { id: '|+i>', label: '|+i⟩', rho: () => densityOf(KETS['|+i>']) },
  { id: 'mixed', label: 'I/2', rho: () => rhoFromBloch({ x: 0, y: 0, z: 0 }) },
]

const STEP_CHOICES = [{ id: 'none', label: 'None' }, ...QC_CHANNELS]

const PAIR_MAPS = [
  { id: 'identity', label: 'Do nothing' },
  ...QC_CHANNELS,
  { id: 'transpose', label: 'Transpose' },
]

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

function Strength({ label, value, onChange, disabled }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 92 }}>{label}</span>
      <input
        type="range" min="0" max="1" step="0.01" value={value} disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={value.toFixed(2)}
        style={{ flex: 1, accentColor: 'var(--accent)' }}
      />
      <span className="font-mono">{value.toFixed(2)}</span>
    </label>
  )
}

function Step({ n, channel, setChannel, p, setP }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div role="group" aria-label={`Channel ${n}`} style={row}>
        <span className="section-eyebrow" style={{ minWidth: 80 }}>Channel {n}</span>
        {STEP_CHOICES.map((c) => (
          <button key={c.id} type="button" aria-pressed={channel === c.id} onClick={() => setChannel(c.id)} style={pill(channel === c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      <Strength label={`Strength ${n}`} value={p} onChange={setP} disabled={channel === 'none'} />
    </div>
  )
}

const run = (rho, channel, p) => (channel === 'none' ? rho : applyKraus(rho, krausOf(channel, p)))

function OneQubit() {
  const [start, setStart] = useState('|+>')
  const [c1, setC1] = useState('phase_flip')
  const [p1, setP1] = useState(0.1)
  const [c2, setC2] = useState('none')
  const [p2, setP2] = useState(0.2)

  const rho0 = STARTS.find((s) => s.id === start).rho()
  const rho1 = run(rho0, c1, p1)
  const rho2 = run(rho1, c2, p2)
  const r = blochOf(rho2)
  const [l1, l2] = spectrum(rho2)

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Start state" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Start</span>
          {STARTS.map((s) => (
            <button key={s.id} type="button" aria-pressed={start === s.id} onClick={() => setStart(s.id)} style={pill(start === s.id)}>
              {s.label}
            </button>
          ))}
        </div>
        <Step n={1} channel={c1} setChannel={setC1} p={p1} setP={setP1} />
        <Step n={2} channel={c2} setChannel={setC2} p={p2} setP={setP2} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <DensityGrid rho={rho0} title="Start" />
          <DensityGrid rho={rho2} title="After both channels" />
        </div>
        <BlochSphere state={{ vector: r }} stateLabel="ρ" note="The output state. A channel never sends a state outside the sphere." />
      </div>

      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="Purity: start">{purity(rho0).toFixed(3)}</Fact>
          <Fact label="Purity: after 1">{purity(rho1).toFixed(3)}</Fact>
          <Fact label="Purity: after 2">{purity(rho2).toFixed(3)}</Fact>
          <Fact label="Bloch vector out">{fmtVec(r, 3)}</Fact>
          <Fact label="Bloch length out">{blochLength(r).toFixed(3)}</Fact>
          <Fact label="Eigenvalues out">{l1.toFixed(3)} and {l2.toFixed(3)}</Fact>
        </dl>
        <SettledReadout
          text={`Start ${prettyKet(start)}, then ${c1 === 'none' ? 'nothing' : `${channelLabel(c1)} at ${p1.toFixed(2)}`}, then ${c2 === 'none' ? 'nothing' : `${channelLabel(c2)} at ${p2.toFixed(2)}`}: Bloch vector ${fmtVec(r, 3)}, purity ${purity(rho2).toFixed(3)}.`}
        />
      </div>
    </>
  )
}

function HalfPair() {
  const [map, setMap] = useState('transpose')
  const [p, setP] = useState(0.5)
  const bell = densityOf(PAIRS['Φ+'])
  const out = map === 'transpose' ? partialTranspose(bell, 'A') : map === 'identity' ? bell : choi(krausOf(map, p))
  const ev = spectrum(out)
  const lowest = ev[ev.length - 1]
  const ok = lowest >= -1e-12

  return (
    <>
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Map on qubit A" style={row}>
          {PAIR_MAPS.map((m) => (
            <button key={m.id} type="button" aria-pressed={map === m.id} onClick={() => setMap(m.id)} style={pill(map === m.id)}>
              {m.label}
            </button>
          ))}
        </div>
        <Strength label="Strength p" value={p} onChange={setP} disabled={map === 'identity' || map === 'transpose'} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, alignItems: 'start' }}>
        <DensityGrid rho={out} title="The map applied to qubit A of Φ+" compact />
        <dl style={{ ...facts, margin: 0 }}>
          {ev.map((v, i) => (
            <Fact key={i} label={`Eigenvalue ${i + 1}`}>{v < -1e-12 ? '−' : ''}{Math.abs(v).toFixed(3)}</Fact>
          ))}
          <Fact label="Verdict">{ok ? 'A state' : 'Not a state'}</Fact>
        </dl>
      </div>
      <SettledReadout text={`${PAIR_MAPS.find((m) => m.id === map).label} on qubit A of Phi plus: lowest eigenvalue ${lowest.toFixed(3)}. ${ok ? 'A state.' : 'Not a state.'}`} />
    </>
  )
}

const MODES = [
  { key: 'one', label: 'One qubit: channels in a row' },
  { key: 'pair', label: 'Half of a pair: test a map' },
]

const INTRO = {
  one: 'Choose a start state and up to two channels, each with its own strength. The lab shows ρ before and after, the purity after each step, and the output on the Bloch sphere.',
  pair: 'Choose a map and apply it to qubit A of Φ+. If any eigenvalue of the result is negative, the map is not a channel.',
}

export default function ChannelLab({ lesson }) {
  const [mode, setMode] = useState('one')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Each experiment names the mode it uses. Change one setting at a time and read the purity after each change." />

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

      {mode === 'one' ? <OneQubit /> : <HalfPair />}
    </div>
  )
}
