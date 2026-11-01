import { useState } from 'react'
import { HAND_NET, HAND_X, HAND_Y, forward, gradients, ACTIVATIONS } from '../../../lib/ml/neuralNets.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle, signed } from './deShared.js'

/**
 * Fig. - the 2-2-1 network the chapter backpropagates by hand. Forward
 * shows each unit's output for the input (1, 0). Backward shows each unit's
 * error δ and the gradient of each output weight, for the target y = 1.
 */

const W = 300
const H = 170
const COL = [40, 150, 260]
const NODE = { x: [60, 120], h: [50, 130], o: [90] }

export default function NnBackprop() {
  const [mode, setMode] = useState('forward')
  const { zs, as } = forward(HAND_NET, HAND_X)
  const g = gradients(HAND_NET, [HAND_X], [HAND_Y])
  const dOut = as[2][0] - HAND_Y
  const dHid = zs[0].map((z, j) => ACTIVATIONS.sigmoid.df(z) * HAND_NET.layers[1].W[0][j] * dOut)
  const f3 = (v) => signed(v, 3)
  const [W1, W2] = [HAND_NET.layers[0].W, HAND_NET.layers[1].W]
  const show = (fwd, bwd) => (mode === 'forward' ? fwd : bwd)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Pass" value={mode} onChange={setMode}
          options={[{ value: 'forward', label: 'Forward' }, { value: 'backward', label: 'Backward' }]} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(24)} role="img"
        aria-label={mode === 'forward'
          ? `Forward pass: hidden outputs ${f3(as[1][0])} and ${f3(as[1][1])}, output ${f3(as[2][0])}.`
          : `Backward pass: output error ${f3(dOut)}, hidden errors ${f3(dHid[0])} and ${f3(dHid[1])}.`}>
        {NODE.x.map((yx, i) => NODE.h.map((yh, j) => (
          <g key={`a${i}${j}`}>
            <line x1={COL[0]} y1={yx} x2={COL[1]} y2={yh} stroke="var(--border-strong)" />
            <text x={(COL[0] + COL[1]) / 2} y={(yx + yh) / 2 + (i ? 9 : -3)} fontSize="7.5" textAnchor="middle" fill="var(--text-muted)">{signed(W1[j][i], 1)}</text>
          </g>
        )))}
        {NODE.h.map((yh, j) => (
          <g key={`b${j}`}>
            <line x1={COL[1]} y1={yh} x2={COL[2]} y2={NODE.o[0]} stroke={mode === 'backward' ? 'var(--ch-accent)' : 'var(--border-strong)'} strokeWidth={mode === 'backward' ? 1.6 : 1} />
            <text x={(COL[1] + COL[2]) / 2} y={(yh + NODE.o[0]) / 2 + (j ? 12 : -5)} fontSize="7.5" textAnchor="middle" fill="var(--text-secondary)">
              {show(`w = ${signed(W2[0][j], 1)}`, `∂L/∂w = ${f3(g[1].W[0][j])}`)}
            </text>
          </g>
        ))}
        {NODE.x.map((y, i) => (
          <g key={`x${i}`}>
            <circle cx={COL[0]} cy={y} r="13" fill="var(--surface-soft)" stroke="var(--border-strong)" />
            <text x={COL[0]} y={y + 3} fontSize="8" textAnchor="middle" fill="var(--text-primary)">x{i ? '₂' : '₁'} = {HAND_X[i]}</text>
          </g>
        ))}
        {NODE.h.map((y, j) => (
          <g key={`h${j}`}>
            <circle cx={COL[1]} cy={y} r="17" fill="var(--surface-soft)" stroke="var(--ch-accent)" />
            <text x={COL[1]} y={y - 2} fontSize="7.5" textAnchor="middle" fill="var(--text-muted)">h{j ? '₂' : '₁'}</text>
            <text x={COL[1]} y={y + 8} fontSize="8" textAnchor="middle" fill="var(--text-primary)">{show(f3(as[1][j]), `δ ${f3(dHid[j])}`)}</text>
          </g>
        ))}
        <circle cx={COL[2]} cy={NODE.o[0]} r="19" fill="var(--surface-soft)" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <text x={COL[2]} y={NODE.o[0] - 3} fontSize="7.5" textAnchor="middle" fill="var(--text-muted)">output</text>
        <text x={COL[2]} y={NODE.o[0] + 8} fontSize="8" textAnchor="middle" fill="var(--text-primary)">{show(f3(as[2][0]), `δ ${f3(dOut)}`)}</text>
        <text x={W / 2} y={H - 6} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">
          {show('Every unit is a sigmoid. Biases are 0.', `Target y = ${HAND_Y}. Output error δ = a − y.`)}
        </text>
      </svg>
      <p className="fig-dm-readout">
        {mode === 'forward' ? (
          <>
            <span>h₁: <b>{f3(as[1][0])}</b></span>
            <span>h₂: <b>{f3(as[1][1])}</b></span>
            <span>Output: <b>{f3(as[2][0])}</b></span>
          </>
        ) : (
          <>
            <span>Output δ: <b>{f3(dOut)}</b></span>
            <span>h₁ δ: <b>{f3(dHid[0])}</b></span>
            <span>h₂ δ: <b>{f3(dHid[1])}</b></span>
          </>
        )}
      </p>
      <SettledReadout text={mode === 'forward'
        ? `Forward: hidden ${f3(as[1][0])} and ${f3(as[1][1])}, output ${f3(as[2][0])}.`
        : `Backward: output error ${f3(dOut)}, hidden errors ${f3(dHid[0])} and ${f3(dHid[1])}.`} />
    </div>
  )
}
