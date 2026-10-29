import { useState } from 'react'
import { rmsSeparation, exists } from '../../../lib/qm/identicalParticles.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'

/**
 * Fig. - two electrons: spin part times space part.
 *
 * The whole state must be antisymmetric. The singlet spin state is
 * antisymmetric, so it pairs with a symmetric space part; the triplet is
 * symmetric, so it pairs with an antisymmetric space part. With both
 * electrons in level 1 no antisymmetric space part exists, so only the
 * singlet is allowed. The readout is the rms separation of the space part.
 */

const W = 280
const H = 92
const SPIN = {
  singlet: { name: 'Singlet', sym: 'antisymmetric', space: 'boson' },
  triplet: { name: 'Triplet', sym: 'symmetric', space: 'fermion' },
}

function Box({ x, title, line, on = true }) {
  return (
    <g>
      <rect x={x} y="18" width="74" height="52" rx="4" fill="var(--surface-soft)" stroke={on ? 'var(--ch-accent)' : 'var(--text-muted)'} strokeDasharray={on ? undefined : '4 3'} strokeWidth="1.5" />
      <text x={x + 37} y="38" fontSize="9" textAnchor="middle" fill="var(--text-primary)">{title}</text>
      <text x={x + 37} y="54" fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{line}</text>
    </g>
  )
}

export default function IpSpinSpace() {
  const [spin, setSpin] = useState('triplet')
  const [same, setSame] = useState(false)
  const s = SPIN[spin]
  const [a, b] = same ? [1, 1] : [1, 2]
  const ok = exists(a, b, s.space)
  const spaceSym = s.space === 'boson' ? 'symmetric' : 'antisymmetric'
  const rms = ok ? rmsSeparation(a, b, s.space) : null

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Spin state">
        {Object.entries(SPIN).map(([k, v]) => (
          <button key={k} type="button" className={`fig-dm-chip${spin === k ? ' is-on' : ''}`} aria-pressed={spin === k} onClick={() => setSpin(k)}>{v.name}</button>
        ))}
      </div>
      <div className="fig-dm-row" role="group" aria-label="Levels">
        <button type="button" className={`fig-dm-chip${!same ? ' is-on' : ''}`} aria-pressed={!same} onClick={() => setSame(false)}>levels 1 and 2</button>
        <button type="button" className={`fig-dm-chip${same ? ' is-on' : ''}`} aria-pressed={same} onClick={() => setSame(true)}>both in level 1</button>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`${s.name} spin, ${s.sym}, times a ${spaceSym} space part${ok ? '' : ', which does not exist for this pair of levels'}.`}>
        <Box x={4} title="spin" line={s.sym} />
        <text x={88} y={48} fontSize="12" textAnchor="middle" fill="var(--text-primary)">×</text>
        <Box x={100} title="space" line={spaceSym} on={ok} />
        <text x={184} y={48} fontSize="12" textAnchor="middle" fill="var(--text-primary)">=</text>
        <Box x={196} title="whole state" line={ok ? 'antisymmetric' : 'zero'} on={ok} />
        <text x={W / 2} y={86} fontSize="8" textAnchor="middle" fill="var(--text-muted)">An antisymmetric part times a symmetric one is antisymmetric.</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Allowed: <b>{ok ? 'yes' : 'no'}</b></span>
        <span>rms separation: <b>{ok ? rms.toFixed(3) : '·'}</b></span>
      </p>
      <SettledReadout text={`${s.name}, ${same ? 'both in level 1' : 'levels 1 and 2'}: ${ok ? `allowed, rms separation ${rms.toFixed(3)}` : 'not allowed'}.`} />
    </div>
  )
}
