import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  mValues, raiseCoefficient, jSquared, jx, commutatorResidual, fracLabel, deg, probUpAtAngle, larmorFrequency,
  direction, PAIR_STATES, pairAnalysis, sameAxis,
} from '../../lib/qm/angularMomentum.js'

/*
 * The spin lab: the Angular Momentum and Spin lesson in one bench.
 *
 * Ladder: choose j, read the 2j + 1 states, the numbers J+ multiplies by,
 * the matrix of Jx, J², and how far [Jx, Jy] is from iħJz (zero).
 * Stern-Gerlach: prepare a spin at angle θ from z, measure along α.
 * Precession: an electron or a proton in a field B, read the Larmor
 * frequency and ⟨S⟩ after a chosen number of turns.
 * Two spins: choose a state, read its triplet and singlet weights and ⟨S²⟩,
 * then measure both spins along one axis β and read the chance of opposite
 * results.
 *
 * Every number comes from lib/qm/angularMomentum.js.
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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const cell = { padding: '4px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)' }
const f3 = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

function fmtHz(f) {
  if (f >= 1e9) return `${(f / 1e9).toFixed(2)} GHz`
  if (f >= 1e6) return `${(f / 1e6).toFixed(2)} MHz`
  return `${(f / 1e3).toFixed(2)} kHz`
}

function Dial({ label, value, min, max, step, onChange, aria, shown }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={shown} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 60, textAlign: 'right' }}>{shown}</span>
    </label>
  )
}

function Group({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 90 }}>{label}</span>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} style={pill(value === o.value)}>{o.label}</button>
      ))}
    </div>
  )
}

function LadderBench() {
  const [j, setJ] = useState(1)
  const ms = mValues(j)
  const X = jx(j)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Group label="Choose j" options={[0.5, 1, 1.5].map((v) => ({ value: v, label: `j = ${fracLabel(v)}` }))} value={j} onChange={setJ} />
      <div style={{ overflowX: 'auto' }}>
        <table aria-label="Ladder of states" style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)' }}>
              <th scope="col" style={{ ...cell, textAlign: 'left' }}>m</th>
              <th scope="col" style={cell}>Jz (ħ)</th>
              <th scope="col" style={cell}>J+ multiplies by (ħ)</th>
            </tr>
          </thead>
          <tbody>
            {ms.map((m) => (
              <tr key={m} data-m={fracLabel(m)} style={{ borderTop: '1px solid var(--border)' }}>
                <th scope="row" style={{ ...cell, textAlign: 'left' }}>{fracLabel(m)}</th>
                <td style={cell}>{f3(m)}</td>
                <td style={cell}>{f3(raiseCoefficient(j, m))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <span className="section-eyebrow">Jx in units of ħ, rows m = {fracLabel(j)} down to {fracLabel(-j)}</span>
        <table aria-label="Matrix of Jx" style={{ borderCollapse: 'collapse', fontSize: 13, marginTop: 6 }}>
          <tbody>
            {X.map((r, i) => (
              <tr key={i}>{r.map((v, k) => <td key={k} style={cell}>{f3(v)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl style={facts}>
        <Fact label="States">{ms.length}</Fact>
        <Fact label="J² (ħ²)">{f3(jSquared(j))}</Fact>
        <Fact label="Largest miss in [Jx, Jy] = iħJz">{f3(commutatorResidual(j))}</Fact>
      </dl>
      <SettledReadout text={`j ${fracLabel(j)}: ${ms.length} states, J squared ${f3(jSquared(j))}.`} />
    </div>
  )
}

function SternGerlachBench() {
  const [theta, setTheta] = useState(0)
  const [alpha, setAlpha] = useState(0)
  const p = probUpAtAngle(deg(alpha - theta))
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Dial label="Spin prepared at θ" value={theta} min={0} max={180} step={10} onChange={setTheta} aria="Prepared angle theta" shown={`${theta}°`} />
      <Dial label="Magnet at α" value={alpha} min={0} max={180} step={10} onChange={setAlpha} aria="Magnet angle alpha" shown={`${alpha}°`} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Both angles are measured from z in the x-z plane: 0° is +z, 90° is +x, 180° is −z.
      </p>
      <dl style={facts}>
        <Fact label="Angle between">{Math.abs(alpha - theta)}°</Fact>
        <Fact label="P(up along α)">{f3(p)}</Fact>
        <Fact label="P(down along α)">{f3(1 - p)}</Fact>
      </dl>
      <SettledReadout text={`Prepared at ${theta}, measured at ${alpha}: up with probability ${f3(p)}.`} />
    </div>
  )
}

function PrecessionBench() {
  const [particle, setParticle] = useState('proton')
  const [B, setB] = useState(1)
  const [turns, setTurns] = useState(0)
  const f = larmorFrequency(particle, B)
  const n = direction(Math.PI / 2, 2 * Math.PI * turns)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Group label="Particle" options={[{ value: 'proton', label: 'Proton' }, { value: 'electron', label: 'Electron' }]} value={particle} onChange={setParticle} />
      <Dial label="Field B" value={B} min={0.05} max={3} step={0.05} onChange={setB} aria="Magnetic field in tesla" shown={`${B.toFixed(2)} T`} />
      <Dial label="Time t / T" value={turns} min={0} max={2} step={0.05} onChange={setTurns} aria="Time in turns" shown={turns.toFixed(2)} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        The spin starts along +x and the field is along z. T is one Larmor period.
      </p>
      <dl style={facts}>
        <Fact label="Larmor frequency">{fmtHz(f)}</Fact>
        <Fact label="⟨Sx⟩ (ħ)">{f3(n[0] / 2)}</Fact>
        <Fact label="⟨Sy⟩ (ħ)">{f3(n[1] / 2)}</Fact>
        <Fact label="⟨Sz⟩ (ħ)">{f3(n[2] / 2)}</Fact>
      </dl>
      <SettledReadout text={`${particle} at ${B.toFixed(2)} tesla: ${fmtHz(f)}.`} />
    </div>
  )
}

function TwoSpinBench() {
  const [key, setKey] = useState('updown')
  const [beta, setBeta] = useState(0)
  const amps = PAIR_STATES[key].amps
  const a = pairAnalysis(amps)
  const c = sameAxis(amps, deg(beta))
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Group label="State" options={Object.entries(PAIR_STATES).map(([k, v]) => ({ value: k, label: v.label }))} value={key} onChange={setKey} />
      <Dial label="Both analysers at β" value={beta} min={0} max={180} step={15} onChange={setBeta} aria="Common analyser angle beta" shown={`${beta}°`} />
      <dl style={facts}>
        <Fact label="P(S = 1)">{f3(a.pTriplet)}</Fact>
        <Fact label="P(S = 0)">{f3(a.pSinglet)}</Fact>
        <Fact label="⟨S²⟩ (ħ²)">{f3(a.s2)}</Fact>
        <Fact label="⟨Sz⟩ (ħ)">{f3(a.sz)}</Fact>
        <Fact label="P(opposite along β)">{f3(c.opposite)}</Fact>
      </dl>
      <SettledReadout text={`${PAIR_STATES[key].label}: singlet ${f3(a.pSinglet)}, opposite along ${beta} degrees ${f3(c.opposite)}.`} />
    </div>
  )
}

const MODES = [
  { value: 'ladder', label: 'Ladder' },
  { value: 'sg', label: 'Stern-Gerlach' },
  { value: 'precession', label: 'Precession' },
  { value: 'pair', label: 'Two spins' },
]

export default function SpinLab({ lesson }) {
  const [mode, setMode] = useState('ladder')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div role="group" aria-label="Mode" style={row}>
        {MODES.map((m) => (
          <button key={m.value} type="button" aria-pressed={mode === m.value} onClick={() => setMode(m.value)} style={pill(mode === m.value)}>{m.label}</button>
        ))}
      </div>

      {mode === 'ladder' && <LadderBench />}
      {mode === 'sg' && <SternGerlachBench />}
      {mode === 'precession' && <PrecessionBench />}
      {mode === 'pair' && <TwoSpinBench />}
    </div>
  )
}
