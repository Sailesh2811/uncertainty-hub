import { useState } from 'react'
import { PAIR_STATES, PAIR_LABELS, pairAnalysis } from '../../../lib/qm/angularMomentum.js'
import SettledReadout from './SettledReadout'
import { Chips } from './AjControls.jsx'
import { signed, svgStyle } from './ajShared.js'

/**
 * Fig. - two spin halves, read in two bases.
 *
 * Left: the four amplitudes over ↑↑, ↑↓, ↓↑, ↓↓. Right: the chance that a
 * measurement of total S² finds the pair in the triplet (S = 1) or the
 * singlet (S = 0). A product state such as ↑↓ is half and half; the
 * singlet is all S = 0.
 */

const W = 300
const H = 150
const OPTIONS = Object.entries(PAIR_STATES).map(([k, v]) => ({ value: k, label: v.label }))

export default function AjAddition() {
  const [key, setKey] = useState('updown')
  const amps = PAIR_STATES[key].amps
  const a = pairAnalysis(amps)
  const base = 75
  const scale = 55

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Two-spin state" options={OPTIONS} value={key} onChange={setKey} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(24)} role="img"
        aria-label={`State ${PAIR_STATES[key].label}: triplet probability ${a.pTriplet.toFixed(2)}, singlet ${a.pSinglet.toFixed(2)}.`}>
        <line x1="14" y1={base} x2="180" y2={base} stroke="var(--border-strong)" />
        <text x="14" y="12" fontSize="9" fill="var(--text-muted)">amplitudes</text>
        {amps.map((v, i) => {
          const x = 24 + i * 40
          const h = v * scale
          return (
            <g key={PAIR_LABELS[i]}>
              <rect x={x} y={h >= 0 ? base - h : base} width="26" height={Math.abs(h)} fill="var(--ch-accent)" opacity="0.85" />
              <text x={x + 13} y={H - 6} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">{PAIR_LABELS[i]}</text>
              {Math.abs(v) > 1e-9 && <text x={x + 13} y={h >= 0 ? base - h - 4 : base - h + 11} fontSize="8" textAnchor="middle" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{signed(v)}</text>}
            </g>
          )
        })}
        <text x="206" y="12" fontSize="9" fill="var(--text-muted)">total spin</text>
        {[['S = 1', a.pTriplet], ['S = 0', a.pSinglet]].map(([t, p], i) => {
          const x = 210 + i * 42
          const h = p * (base + 30 - 20)
          return (
            <g key={t}>
              <rect x={x} y={base + 30 - h} width="28" height={h} fill="var(--signal)" opacity="0.85" />
              <text x={x + 14} y={H - 6} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">{t}</text>
              <text x={x + 14} y={base + 26 - h} fontSize="8" textAnchor="middle" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{p.toFixed(2)}</text>
            </g>
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>P(S = 1): <b>{a.pTriplet.toFixed(3)}</b></span>
        <span>P(S = 0): <b>{a.pSinglet.toFixed(3)}</b></span>
        <span>⟨S²⟩: <b>{a.s2.toFixed(3)} ħ²</b></span>
        <span>⟨Sz⟩: <b>{signed(a.sz, 0)} ħ</b></span>
      </p>
      <SettledReadout text={`${PAIR_STATES[key].label}: triplet ${a.pTriplet.toFixed(3)}, singlet ${a.pSinglet.toFixed(3)}, S squared ${a.s2.toFixed(3)}.`} />
    </div>
  )
}
