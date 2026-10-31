import { useMemo, useState } from 'react'
import { toyCurve, allPoints, addPoints, mulPoint } from '../../../lib/pqc/isogenyMultivariate.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - the points of y² = x³ + 3x + 2 over F₉₇, a toy curve with 103
 * points. Add mode marks G = (0, 14), H = (1, 43) and G + H = (64, 70).
 * Multiply mode marks kG for a chosen k: the multiples jump around the grid
 * with no visible pattern, which is why finding k from kG is hard.
 */

const W = 230
const PAD = 22
const sx = (x) => PAD + ((W - PAD - 8) * x) / 96
const sy = (y) => W - PAD - ((W - PAD - 8) * y) / 96
const G = { x: 0, y: 14 }
const H = { x: 1, y: 43 }
const fmt = (P) => (P === null ? '∞' : `(${P.x}, ${P.y})`)

export default function IsCurve() {
  const E = useMemo(() => toyCurve(), [])
  const pts = useMemo(() => allPoints(E), [E])
  const [mode, setMode] = useState('add')
  const [k, setK] = useState(17)
  const sum = addPoints(E, G, H)
  const kG = mulPoint(E, k, G)
  const marks = mode === 'add'
    ? [[G, 'G', 'var(--ch-accent)'], [H, 'H', 'var(--ch-accent)'], [sum, 'G + H', 'var(--signal)']]
    : [[G, 'G', 'var(--ch-accent)'], [kG, `${k}G`, 'var(--signal)']]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="What to show" value={mode} onChange={setMode}
          options={[{ value: 'add', label: 'Add G + H' }, { value: 'mul', label: 'Multiply kG' }]} />
        {mode === 'mul' && (
          <OsSlider label="k" value={k} min={1} max={103} step={1} onChange={setK} aria="Multiplier k" />
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${W}`} style={svgStyle(17)} role="img"
        aria-label={`The ${pts.length} finite points of the curve over F 97. ${marks.map(([P, l]) => `${l} at ${fmt(P)}`).join(', ')}.`}>
        <rect x={PAD} y={8} width={W - PAD - 8} height={W - PAD - 8} fill="none" stroke="var(--border-strong)" />
        {pts.map((P) => (
          <circle key={`${P.x},${P.y}`} cx={sx(P.x)} cy={sy(P.y)} r="1.6" fill="var(--text-secondary)" />
        ))}
        {mode === 'add' && sum && (
          <line x1={sx(G.x)} y1={sy(G.y)} x2={sx(H.x)} y2={sy(H.y)} stroke="var(--ch-accent)" strokeDasharray="2 2" />
        )}
        {marks.map(([P, l, c]) => P && (
          <g key={l}>
            <circle cx={sx(P.x)} cy={sy(P.y)} r="4" fill="none" stroke={c} strokeWidth="1.6" />
            <text x={sx(P.x) + (P.x > 70 ? -6 : 6)} y={sy(P.y) - 6} fontSize="9" textAnchor={P.x > 70 ? 'end' : 'start'} fill={c}>{l}</text>
          </g>
        ))}
        {[0, 48, 96].map((t) => (
          <g key={t}>
            <text x={sx(t)} y={W - 8} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>
            <text x={PAD - 4} y={sy(t) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{t}</text>
          </g>
        ))}
        <text x={W - 8} y={W - 8} fontSize="8" textAnchor="end" fill="var(--text-muted)">x</text>
      </svg>
      <p className="fig-dm-readout">
        {mode === 'add'
          ? <><span>G <b>{fmt(G)}</b></span><span>H <b>{fmt(H)}</b></span><span>G + H <b>{fmt(sum)}</b></span></>
          : <><span>k <b>{k}</b></span><span>kG <b>{fmt(kG)}</b></span></>}
        <span>Points <b>{pts.length + 1}</b></span>
      </p>
      <SettledReadout text={mode === 'add' ? `G + H is ${fmt(sum)}.` : `${k} times G is ${fmt(kG)}.`} />
    </div>
  )
}
