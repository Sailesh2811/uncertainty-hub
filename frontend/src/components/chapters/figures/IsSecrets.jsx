import { useMemo, useState } from 'react'
import { secretScan, jText } from '../../../lib/pqc/isogenyMultivariate.js'
import { svgStyle } from './deShared.js'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - what Alice's public data gives away, at toy size. Each of the 16
 * cells is a possible secret a′, labelled with the j of the curve it
 * reaches. Cells with the same j as Alice's public curve are outlined; the
 * one that also reproduces the published torsion images is filled. The j
 * alone does not pin the secret; the images do.
 */

const W = 300
const CELL = 34

export default function IsSecrets() {
  const [a, setA] = useState(7)
  const scan = useMemo(() => secretScan(a), [a])
  const sameJ = scan.filter((r) => r.sameJ).map((r) => r.secret)
  const sameImg = scan.filter((r) => r.sameImages).map((r) => r.secret)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Alice's secret a" value={a} min={0} max={15} step={1} onChange={setA} aria="Alice's true secret" />
      </div>
      <svg viewBox={`0 0 ${W} ${2 * CELL + 30}`} style={svgStyle(20)} role="img"
        aria-label={`Secrets reaching the same j as Alice: ${sameJ.join(', ')}. Secrets matching her published images: ${sameImg.join(', ')}.`}>
        {scan.map((r, i) => {
          const x = 10 + (i % 8) * CELL + (i % 8) * 1.5
          const y = 10 + Math.floor(i / 8) * (CELL + 4)
          return (
            <g key={r.secret}>
              <rect x={x} y={y} width={CELL} height={CELL} rx="4"
                fill={r.sameImages ? 'var(--signal)' : 'var(--surface-soft)'} fillOpacity={r.sameImages ? 0.25 : 1}
                stroke={r.sameJ ? 'var(--signal)' : 'var(--border)'} strokeWidth={r.sameJ ? 1.6 : 0.8} />
              <text x={x + CELL / 2} y={y + 13} fontSize="9" textAnchor="middle" fill="var(--text-primary)">{r.secret}</text>
              <text x={x + CELL / 2} y={y + 26} fontSize="6.5" textAnchor="middle" fill="var(--text-secondary)">{jText(r.j)}</text>
            </g>
          )
        })}
        <text x={10} y={2 * CELL + 26} fontSize="8" fill="var(--text-muted)">Each cell: a secret a′ and the j its walk reaches</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Same j <b>{sameJ.join(', ')}</b></span>
        <span>Same images <b>{sameImg.join(', ')}</b></span>
      </p>
      <SettledReadout text={`Secret ${a}: ${sameJ.length} secrets share its j, ${sameImg.length} reproduces its images.`} />
    </div>
  )
}
