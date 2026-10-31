import { useState } from 'react'
import { DETECTORS, DETECTOR_KEYS, darkPerGate, measuredRate, jitterSpill } from '../../../lib/qcomm/polarisation.js'
import { svgStyle } from './snScales.js'
import { Chips } from './snShared.jsx'
import { num, sci } from './nlShared.js'

/**
 * Fig. - Four photon counters side by side.
 *
 * Bars: detection efficiency η for a photomultiplier, a silicon SPAD, a
 * gated InGaAs SPAD and a superconducting nanowire (SNSPD), at the
 * wavelengths each is used for. Pick one for the rest: the dark-click
 * probability in a 1 ns gate (dark rate × window), the counted rate when
 * 10⁵ photons a second arrive (dead time τ: R/(1 + Rτ)), and the share of
 * clicks that jitter pushes outside a 1 ns slot. The InGaAs SPAD has a dark
 * probability of 10⁻⁶ per gate, halves a 10⁵ per second rate with its
 * 10 µs dead time, and spills 1.24% of clicks from a 1 ns slot. Values are
 * typical orders of magnitude for each technology, not one datasheet.
 */

const SHORT = { pmt: 'PMT', si: 'Si SPAD', ingaas: 'InGaAs', snspd: 'SNSPD' }

function time(s) {
  if (s >= 1e-6) return `${num(s * 1e6, 0)} µs`
  if (s >= 1e-9) return `${num(s * 1e9, 0)} ns`
  return `${num(s * 1e12, 0)} ps`
}

export default function PoDetectors() {
  const [key, setKey] = useState('ingaas')
  const det = DETECTORS[key]
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Detector" options={DETECTOR_KEYS.map((k) => ({ value: k, label: SHORT[k] }))} value={key} onChange={setKey} />
      </div>
      <svg viewBox="0 0 236 112" style={svgStyle(19)} role="img"
        aria-label={`Detection efficiencies: ${DETECTOR_KEYS.map((k) => `${SHORT[k]} ${num(DETECTORS[k].eta, 2)}`).join(', ')}.`}>
        <line x1={14} y1={88} x2={226} y2={88} stroke="var(--border-strong)" />
        <text x={14} y={10} fontSize="8" fill="var(--text-secondary)">detection efficiency η</text>
        {DETECTOR_KEYS.map((k, i) => {
          const x = 24 + i * 52
          const h = 70 * DETECTORS[k].eta
          const on = k === key
          return (
            <g key={k}>
              <rect x={x} y={88 - h} width={36} height={h} fill={on ? 'var(--ch-accent, var(--accent))' : 'var(--text-muted)'} />
              <text x={x + 18} y={84 - h} fontSize="8" textAnchor="middle" fill="var(--text-primary)">{num(DETECTORS[k].eta, 2)}</text>
              <text x={x + 18} y={100} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{SHORT[k]}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>{det.name}, {det.band}</span>
        <span>Dark per 1 ns gate: <b>{sci(darkPerGate(det), 2)}</b></span>
        <span>Dead time: <b>{time(det.dead)}</b>; 10⁵/s counted as <b>{sci(measuredRate(1e5, det.dead), 2)}/s</b></span>
        <span>Jitter: <b>{time(det.jitter)}</b>; outside a 1 ns slot <b>{num(100 * jitterSpill(det.jitter, 1e-9), 2)}%</b></span>
        <span>Afterpulse probability: <b>{num(100 * det.ap, 0)}%</b></span>
      </p>
    </div>
  )
}
