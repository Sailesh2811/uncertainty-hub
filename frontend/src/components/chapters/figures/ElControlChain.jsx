import { useState } from 'react'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle } from './snScales.js'

/**
 * Fig. - the electronics around one superconducting qubit.
 *
 * Two rows of boxes: the control path out (FPGA, DAC, mixer, attenuators,
 * qubit) and the readout path back (resonator, amplifier, mixer, ADC, FPGA).
 * Choosing a stage highlights it and names the lesson part that teaches the
 * circuit inside it.
 */

const W = 300
const H = 120
const OUT = ['FPGA', 'DAC', 'Mixer', 'Fridge', 'Qubit']
const BACK = ['FPGA', 'ADC', 'Mixer', 'Amplifier', 'Resonator']
const STAGES = [
  { value: 'FPGA', label: 'FPGA', says: 'Logic and flip-flops: the sequencer counts clock ticks and starts each pulse on time (parts 02 and 03).' },
  { value: 'Mixer', label: 'Mixer', says: 'Filters: the mixer makes unwanted sidebands that RC and RLC filters remove (parts 04 and 05).' },
  { value: 'Resonator', label: 'Resonator', says: 'An RLC circuit: the readout resonator is a series or parallel LC with a quality factor Q (part 04).' },
  { value: 'Amplifier', label: 'Amplifier', says: 'Op amps and transimpedance amplifiers raise a weak signal above the noise of what follows (part 07).' },
]

function Row({ names, y, on, arrowLeft }) {
  const bw = 46
  const gap = (W - 10 - names.length * bw) / (names.length - 1)
  return names.map((n, i) => {
    const x = 5 + i * (bw + gap)
    const hit = n === on
    const ax = x + bw
    return (
      <g key={`${y}-${n}-${i}`}>
        <rect x={x} y={y} width={bw} height={24} rx="4" fill={hit ? 'var(--ch-accent)' : 'var(--surface-soft)'}
          fillOpacity={hit ? 0.18 : 1} stroke={hit ? 'var(--ch-accent)' : 'var(--border-strong)'} />
        <text x={x + bw / 2} y={y + 15} fontSize="7.5" textAnchor="middle" fill="var(--text-primary)">{n}</text>
        {i < names.length - 1 && (arrowLeft
          ? <path d={`M${ax + gap - 2} ${y + 12} L${ax + 2} ${y + 12} M${ax + 6} ${y + 9} L${ax + 2} ${y + 12} L${ax + 6} ${y + 15}`} fill="none" stroke="var(--text-muted)" />
          : <path d={`M${ax + 2} ${y + 12} L${ax + gap - 2} ${y + 12} M${ax + gap - 6} ${y + 9} L${ax + gap - 2} ${y + 12} L${ax + gap - 6} ${y + 15}`} fill="none" stroke="var(--text-muted)" />)}
      </g>
    )
  })
}

export default function ElControlChain() {
  const [on, setOn] = useState('FPGA')
  const stage = STAGES.find((s) => s.value === on)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Stage" options={STAGES} value={on} onChange={setOn} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`The control path FPGA, DAC, mixer, fridge, qubit, and the readout path resonator, amplifier, mixer, ADC, FPGA. ${on} is highlighted.`}>
        <text x={5} y={12} fontSize="8" fill="var(--text-secondary)">control: out to the qubit</text>
        <Row names={OUT} y={18} on={on} />
        <text x={5} y={68} fontSize="8" fill="var(--text-secondary)">readout: back from the qubit</text>
        <Row names={BACK} y={74} on={on} arrowLeft />
        <text x={W / 2} y={114} fontSize="7.5" textAnchor="middle" fill="var(--text-muted)">room temperature at both ends, the qubit near 10 mK</text>
      </svg>

      <p className="fig-dm-readout"><span>{stage.says}</span></p>
      <SettledReadout text={`${on}: ${stage.says}`} />
    </div>
  )
}
