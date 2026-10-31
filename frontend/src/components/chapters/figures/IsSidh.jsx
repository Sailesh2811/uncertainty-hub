import { useMemo, useState } from 'react'
import { toySidh, jText } from '../../../lib/pqc/isogenyMultivariate.js'
import { svgStyle } from './deShared.js'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - the SIDH square, computed for p = 431. Alice walks four 2-isogenies
 * from E0 with secret a, Bob three 3-isogenies with secret b. Each sends the
 * other a curve and the images of the other's two torsion points. Each then
 * walks from the other's curve, and both land on curves with the same j.
 */

const W = 300
const H = 200

function Box({ x, y, title, j, hot }) {
  return (
    <g>
      <rect x={x - 52} y={y - 20} width="104" height="40" rx="6" fill="var(--surface-soft)"
        stroke={hot ? 'var(--signal)' : 'var(--border-strong)'} strokeWidth={hot ? 1.6 : 1} />
      <text x={x} y={y - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{title}</text>
      <text x={x} y={y + 11} fontSize="10" textAnchor="middle" fill={hot ? 'var(--signal)' : 'var(--text-primary)'}>j = {j}</text>
    </g>
  )
}

export default function IsSidh() {
  const [a, setA] = useState(7)
  const [b, setB] = useState(2)
  const r = useMemo(() => toySidh(a, b), [a, b])
  const kA = jText(r.aliceKey)
  const kB = jText(r.bobKey)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Alice's secret a" value={a} min={0} max={15} step={1} onChange={setA} aria="Alice's secret" />
        <OsSlider label="Bob's secret b" value={b} min={0} max={26} step={1} onChange={setB} aria="Bob's secret" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Start j 1728. Alice reaches j ${jText(r.alicePublic.j)}, Bob reaches j ${jText(r.bobPublic.j)}. Both end at j ${kA}.`}>
        <defs>
          <marker id="is-sidh-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--text-secondary)" />
          </marker>
        </defs>
        <line x1="112" y1="40" x2="186" y2="40" stroke="var(--text-secondary)" markerEnd="url(#is-sidh-arrow)" />
        <line x1="60" y1="62" x2="60" y2="136" stroke="var(--text-secondary)" markerEnd="url(#is-sidh-arrow)" />
        <line x1="240" y1="62" x2="240" y2="136" stroke="var(--text-secondary)" strokeDasharray="3 2" markerEnd="url(#is-sidh-arrow)" />
        <line x1="112" y1="160" x2="186" y2="160" stroke="var(--text-secondary)" strokeDasharray="3 2" markerEnd="url(#is-sidh-arrow)" />
        <text x="150" y="32" fontSize="8" textAnchor="middle" fill="var(--text-muted)">Alice: four 2-steps</text>
        <text x="54" y="102" fontSize="8" textAnchor="end" fill="var(--text-muted)">Bob</text>
        <text x="54" y="112" fontSize="8" textAnchor="end" fill="var(--text-muted)">three 3-steps</text>
        <text x="246" y="102" fontSize="8" fill="var(--text-muted)">Bob, using</text>
        <text x="246" y="112" fontSize="8" fill="var(--text-muted)">Alice&apos;s images</text>
        <text x="150" y="152" fontSize="8" textAnchor="middle" fill="var(--text-muted)">Alice, using Bob&apos;s images</text>
        <Box x={60} y={40} title="E0" j="1728" />
        <Box x={240} y={40} title="Alice publishes EA" j={jText(r.alicePublic.j)} />
        <Box x={60} y={160} title="Bob publishes EB" j={jText(r.bobPublic.j)} />
        <Box x={240} y={160} title="Shared curve" j={kA} hot />
      </svg>
      <p className="fig-dm-readout">
        <span>Alice&apos;s key <b>{kA}</b></span>
        <span>Bob&apos;s key <b>{kB}</b></span>
        <span>Match <b>{kA === kB ? 'yes' : 'no'}</b></span>
      </p>
      <SettledReadout text={`Secrets ${a} and ${b}: both reach j ${kA}.`} />
    </div>
  )
}
