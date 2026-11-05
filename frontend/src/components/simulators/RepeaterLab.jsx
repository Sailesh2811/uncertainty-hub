import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { nestedRepeater, PURIFY_THRESHOLD, TELEPORT_BOUND } from '../../lib/quantum/repeaterMath.js'
import { teleportFidelity } from '../chapters/figures/quantumNetworking.js'

/*
 * The repeater lab: a nested repeater built from the chapter's parts.
 *
 * Fresh link fidelity, swap levels (2ⁿ segments), purification rounds per
 * level, protocol (BBPSSW twirls to Werner, DEJMPS keeps the Bell-diagonal
 * weights), memory time T and segment length. The lab shows the fidelity
 * after each level against the purification threshold 1/2, the fidelity a
 * qubit teleported through the delivered pair would have, the raw pairs
 * behind one delivered pair, the mean wait for two neighbouring links, and a
 * lower bound on delivery time. Every number is
 * lib/quantum/repeaterMath.js::nestedRepeater.
 *
 * The bar of 2/3 (TELEPORT_BOUND) is for the teleported qubit, not for the
 * pair. A pair of fidelity F with Φ+ teleports at (2F + 1)/3, which passes
 * 2/3 exactly when F passes 1/2, so one line decides both whether the pair
 * can be purified and whether it beats a classical channel. This lab used to
 * compare F itself to 2/3 and called pairs between 1/2 and 2/3 unusable,
 * which they are not.
 */

const MEMORY = [1, 10, 100, 1000, 10000]
const PROTOCOLS = [
  { id: 'bbpssw', label: 'BBPSSW' },
  { id: 'dejmps', label: 'DEJMPS' },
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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }

function Dial({ label, value, min, max, step, onChange, aria, shown }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 130 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={shown} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 56, textAlign: 'right' }}>{shown}</span>
    </label>
  )
}

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
// 1.04 × 10⁵, with a real superscript: a caret would print as a caret.
const formatCount = (v) => {
  if (v < 1e5) return v.toFixed(1)
  const [m, e] = v.toExponential(2).split('e+')
  return `${m} × 10${[...e].map((c) => SUP[c]).join('')}`
}
const formatSeconds = (s) => (s < 1 ? `${(s * 1000).toFixed(2)} ms` : `${s.toFixed(2)} s`)

// Two tiers, not three: above 1/2 the pair teleports better than any
// classical channel (teleportFidelity > TELEPORT_BOUND) and can be purified;
// at or below 1/2 it does neither.
function verdictOf(f) {
  return teleportFidelity(f) > TELEPORT_BOUND && f > PURIFY_THRESHOLD
    ? 'Above 1/2: usable'
    : 'Below 1/2: lost'
}

const W = 300
const H = 150
const P = 30

export default function RepeaterLab({ lesson }) {
  const [f0, setF0] = useState(0.95)
  const [levels, setLevels] = useState(3)
  const [rounds, setRounds] = useState(1)
  const [protocol, setProtocol] = useState('bbpssw')
  const [memoryMs, setMemoryMs] = useState(1000)
  const [km, setKm] = useState(25)

  const n = nestedRepeater({ f0, levels, rounds, protocol, memoryMs, segmentKm: km })
  const sx = (l) => P + (W - 2 * P) * (l / Math.max(1, levels))
  const sy = (f) => H - P - (H - 2 * P) * ((f - 0.25) / 0.75)
  const pts = n.trace.map((t) => `${sx(t.level).toFixed(1)},${sy(t.fidelity).toFixed(1)}`).join(' ')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the final fidelity before you change a dial, then read it." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="Fresh link F0" value={f0} min={0.8} max={1} step={0.01} onChange={setF0} aria="Fresh link fidelity" shown={f0.toFixed(2)} />
        <Dial label="Swap levels n" value={levels} min={1} max={5} step={1} onChange={setLevels} aria="Swap levels" shown={String(levels)} />
        <Dial label="Rounds per level m" value={rounds} min={0} max={3} step={1} onChange={setRounds} aria="Purification rounds per level" shown={String(rounds)} />
        <Dial label="Segment length" value={km} min={10} max={100} step={5} onChange={setKm} aria="Segment length in km" shown={`${km} km`} />
        <div role="group" aria-label="Protocol" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 130 }}>Protocol</span>
          {PROTOCOLS.map((p) => (
            <button key={p.id} type="button" aria-pressed={protocol === p.id} onClick={() => setProtocol(p.id)} style={pill(protocol === p.id)}>{p.label}</button>
          ))}
        </div>
        <div role="group" aria-label="Memory time" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 130 }}>Memory T</span>
          {MEMORY.map((m) => (
            <button key={m} type="button" aria-pressed={memoryMs === m} onClick={() => setMemoryMs(m)} style={pill(memoryMs === m)}>{m} ms</button>
          ))}
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '24rem', width: '100%', display: 'block', marginInline: 'auto' }}
          aria-label={`Fidelity after each level, ending at ${n.fidelity.toFixed(3)}.`}>
          <line x1={P} y1={H - P} x2={W - P} y2={H - P} stroke="var(--border)" />
          <line x1={P} y1={P} x2={P} y2={H - P} stroke="var(--border)" />
          {[[PURIFY_THRESHOLD, '1/2']].map(([v, t]) => (
            <g key={t}>
              <line x1={P} y1={sy(v)} x2={W - P} y2={sy(v)} stroke="var(--border-strong)" strokeDasharray="4 3" />
              <text x={W - P + 4} y={sy(v) + 3} fontSize="9" fill="var(--text-muted)">{t}</text>
            </g>
          ))}
          <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth="2" />
          {n.trace.map((t) => (
            <g key={t.level}>
              <circle cx={sx(t.level)} cy={sy(t.fidelity)} r="3.5" fill="var(--accent)" />
              <text x={sx(t.level)} y={H - P + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t.level}</text>
            </g>
          ))}
          <text x={P - 4} y={sy(1) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">1</text>
          <text x={P - 4} y={sy(0.25) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">0.25</text>
          <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">level</text>
        </svg>

        <dl style={facts}>
          {n.trace.slice(1).map((t) => (
            <Fact key={t.level} label={`Level ${t.level}`}>{t.fidelity.toFixed(3)}</Fact>
          ))}
        </dl>
        <dl style={facts}>
          <Fact label="Distance">{`${n.totalKm} km in ${n.segments} segments`}</Fact>
          <Fact label="Final fidelity">{n.fidelity.toFixed(3)}</Fact>
          <Fact label="Teleports at, (2F + 1)/3">{teleportFidelity(n.fidelity).toFixed(3)}</Fact>
          <Fact label="Verdict">{verdictOf(n.fidelity)}</Fact>
          <Fact label="Raw pairs per delivered pair">{formatCount(n.rawPairs)}</Fact>
          <Fact label="Link success p">{n.p.toFixed(3)}</Fact>
          <Fact label="Two links ready, mean">{formatSeconds(n.waitSeconds)}</Fact>
          <Fact label="Stored pair keeps">{n.storedFactor.toFixed(3)}</Fact>
          <Fact label="Delivery time, lower bound">{formatSeconds(n.deliverSeconds)}</Fact>
          <Fact label="Direct fibre attempts">{formatCount(n.directAttempts)}</Fact>
        </dl>
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          Model: swaps always succeed, only level 1 waits in memory, and the delivery time assumes every segment works in parallel with nothing else waiting, so it is a lower bound.
        </p>
        <SettledReadout text={`${n.segments} segments of ${km} km, ${rounds} ${protocol === 'dejmps' ? 'DEJMPS' : 'BBPSSW'} rounds a level, memory ${memoryMs} ms: final fidelity ${n.fidelity.toFixed(3)}, ${formatCount(n.rawPairs)} raw pairs per delivered pair.`} />
      </div>
    </div>
  )
}
