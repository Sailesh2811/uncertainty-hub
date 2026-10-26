import { useState } from 'react'
import { PRESETS, marginals, productOf, independenceGap } from '../../../lib/toolkit/probability.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a joint table with its marginals, beside the table independence
 * would give.
 *
 * Rows are the left bit a, columns the right bit b. The margins are the row
 * and column sums. The second table multiplies the margins, p(a)p(b): if it
 * matches the first cell by cell, the bits are independent.
 */

const TABLES = {
  ...PRESETS,
  skewed: { label: 'Correlated', p: [0.4, 0.1, 0.2, 0.3] },
}

const CELL = 46
const svgStyle = { maxWidth: '24rem', display: 'block', margin: '0 auto', width: '100%' }

function Grid({ x0, title, cells, rowM, colM, highlight }) {
  const y0 = 30
  return (
    <g>
      <text x={x0 + CELL} y={14} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">{title}</text>
      {[0, 1].map((b) => (
        <text key={`h${b}`} x={x0 + CELL * b + CELL / 2} y={y0 - 4} fontSize="9" textAnchor="middle" fill="var(--text-muted)">b = {b}</text>
      ))}
      {[0, 1].map((a) => (
        <g key={a}>
          {x0 < 60 && <text x={x0 - 4} y={y0 + CELL * a + CELL / 2 + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">a = {a}</text>}
          {[0, 1].map((b) => {
            const v = cells[2 * a + b]
            return (
              <g key={b}>
                <rect x={x0 + CELL * b} y={y0 + CELL * a} width={CELL} height={CELL}
                  fill="var(--ch-accent)" fillOpacity={0.08 + 0.7 * v} stroke={highlight && highlight[2 * a + b] ? 'var(--signal)' : 'var(--border)'}
                  strokeWidth={highlight && highlight[2 * a + b] ? 2 : 1} />
                <text x={x0 + CELL * b + CELL / 2} y={y0 + CELL * a + CELL / 2 + 4} fontSize="11" textAnchor="middle"
                  fill="var(--text-primary)" fontFamily="var(--font-mono)">{v.toFixed(2)}</text>
              </g>
            )
          })}
          {rowM && <text x={x0 + 2 * CELL + 6} y={y0 + CELL * a + CELL / 2 + 4} fontSize="10" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{rowM[a].toFixed(2)}</text>}
        </g>
      ))}
      {colM && [0, 1].map((b) => (
        <text key={`c${b}`} x={x0 + CELL * b + CELL / 2} y={y0 + 2 * CELL + 14} fontSize="10" textAnchor="middle" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{colM[b].toFixed(2)}</text>
      ))}
    </g>
  )
}

export default function ProbJoint() {
  const [key, setKey] = useState('skewed')
  const joint = TABLES[key].p
  const { a, b } = marginals(joint)
  const prod = productOf(joint)
  const gap = independenceGap(joint)
  const off = joint.map((x, i) => Math.abs(x - prod[i]) > 1e-9)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Joint distribution">
        {Object.entries(TABLES).map(([k, v]) => (
          <button key={k} type="button" className={`fig-dm-chip${k === key ? ' is-on' : ''}`} aria-pressed={k === key} onClick={() => setKey(k)}>
            {v.label}
          </button>
        ))}
      </div>

      <svg viewBox="0 0 300 150" style={svgStyle} role="img"
        aria-label={`Joint table p(00) ${joint[0]}, p(01) ${joint[1]}, p(10) ${joint[2]}, p(11) ${joint[3]}. Marginals p(a = 1) ${a[1].toFixed(2)}, p(b = 1) ${b[1].toFixed(2)}. ${gap < 1e-9 ? 'Independent.' : 'Not independent.'}`}>
        <Grid x0={42} title="joint p(a, b)" cells={joint} rowM={a} colM={b} highlight={off} />
        <Grid x0={196} title="p(a) × p(b)" cells={prod} highlight={off} />
      </svg>

      <p className="fig-dm-readout">
        <span>p(a = 1): <b>{a[1].toFixed(2)}</b></span>
        <span>p(b = 1): <b>{b[1].toFixed(2)}</b></span>
        <span>Largest gap: <b>{gap.toFixed(2)}</b></span>
        <span><b>{gap < 1e-9 ? 'Independent' : 'Not independent'}</b></span>
      </p>
      <SettledReadout text={`${TABLES[key].label}: largest gap from independence ${gap.toFixed(2)}.`} />
    </div>
  )
}
