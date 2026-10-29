import { useState } from 'react'
import { shiftRegister, bitString } from '../../../lib/lab/electronics.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import { svgStyle } from './snScales.js'

/**
 * Fig. - a 4-bit shift register clocked four times with the input 1, 0, 1, 1.
 *
 * Top: the input D and the clock. Below: Q0 to Q3 as timing traces. The
 * slider steps through the clock edges; the boxes show the register after
 * the chosen edge, written Q3 Q2 Q1 Q0.
 */

const W = 300
const H = 150
const INPUT = [1, 0, 1, 1]
const STATES = shiftRegister(INPUT)
const X0 = 46
const DX = 56

const level = (bits, y) => {
  let d = ''
  bits.forEach((v, i) => {
    const x = X0 + i * DX
    const yy = y - 10 * v
    d += `${i ? 'L' : 'M'}${x} ${yy} L${x + DX} ${yy} `
  })
  return d
}

export default function ElShift() {
  const [k, setK] = useState(4)
  const now = STATES[k]
  // Traces hold each Q after edge i for one clock period.
  const traces = [0, 1, 2, 3].map((q) => STATES.slice(1).map((s) => s[q]))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Clock edges" value={k} min={0} max={4} step={1} onChange={setK} aria="Clock edges so far" />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Input 1, 0, 1, 1. After ${k} clock edges the register reads ${bitString(now)}, written Q3 Q2 Q1 Q0.`}>
        <text x={4} y={20} fontSize="8" fill="var(--text-secondary)">D</text>
        <path d={level(INPUT, 22)} fill="none" stroke="var(--text-secondary)" />
        {[0, 1, 2, 3].map((q) => (
          <g key={q}>
            <text x={4} y={46 + 20 * q} fontSize="8" fill="var(--text-secondary)">Q{q}</text>
            <path d={level(traces[q], 48 + 20 * q)} fill="none" stroke="var(--ch-accent)" />
          </g>
        ))}
        {[1, 2, 3, 4].map((e) => (
          <g key={e}>
            <line x1={X0 + (e - 1) * DX} y1={8} x2={X0 + (e - 1) * DX} y2={124} stroke="var(--border)" strokeDasharray="2 2" />
            <text x={X0 + (e - 1) * DX} y={134} fontSize="7" textAnchor="middle" fill="var(--text-muted)">edge {e}</text>
          </g>
        ))}
        {k > 0 && <rect x={X0 + (k - 1) * DX} y={8} width={DX} height={116} fill="var(--signal)" fillOpacity="0.08" />}
        <text x={W / 2} y={147} fontSize="8.5" textAnchor="middle" fill="var(--signal)" fontFamily="var(--font-mono)">
          Q3 Q2 Q1 Q0 = {bitString(now).split('').join(' ')}
        </text>
      </svg>

      <SettledReadout text={`After ${k} clock edges the register reads ${bitString(now)}.`} />
    </div>
  )
}
