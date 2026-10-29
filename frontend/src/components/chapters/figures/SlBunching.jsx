import { useState } from 'react'
import { G2_COHERENT, G2_THERMAL, g2Fock } from '../../../lib/sensing/lightStates.js'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'
import { fmt } from './slShared.js'

/**
 * Fig. - g2(0) for three kinds of light, beside a Hanbury Brown and Twiss
 * set-up.
 *
 * Left: the beam meets a 50:50 beam splitter and each output goes to a
 * detector; g2(0) compares the rate of coincidences with what independent
 * clicks would give. Right: bars at 2 (thermal), 1 (coherent) and 1 − 1/n
 * (Fock |n⟩), with a dashed line at 1. Above the line the photons bunch,
 * below it they anti-bunch.
 */

const W = 300
const H = 150

export default function SlBunching() {
  const [n, setN] = useState(1)
  const bars = [
    { name: 'Thermal', g: G2_THERMAL },
    { name: 'Coherent', g: G2_COHERENT },
    { name: `Fock n = ${n}`, g: g2Fock(n) },
  ]
  const bx = 150
  const bw = 34
  const sy = (g) => 120 - 45 * g
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Fock n" value={n} min={1} max={10} step={1} onChange={setN} aria="Photon number of the Fock state" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
        aria-label={`g2 at zero delay: thermal 2, coherent 1, Fock with ${n} photons ${fmt(g2Fock(n))}.`}>
        {/* Hanbury Brown and Twiss: beam, splitter, two detectors, a coincidence counter. */}
        <line x1={8} y1={60} x2={60} y2={60} stroke="var(--ch-accent)" strokeWidth="2" />
        <rect x={52} y={52} width={16} height={16} fill="none" stroke="var(--text-secondary)" transform="rotate(45 60 60)" />
        <line x1={60} y1={60} x2={110} y2={60} stroke="var(--ch-accent)" strokeWidth="1.5" />
        <line x1={60} y1={60} x2={60} y2={105} stroke="var(--ch-accent)" strokeWidth="1.5" />
        <rect x={110} y={52} width={14} height={16} fill="var(--signal)" opacity="0.7" />
        <rect x={52} y={105} width={16} height={14} fill="var(--signal)" opacity="0.7" />
        <text x={117} y={46} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">D1</text>
        <text x={60} y={132} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">D2</text>
        <text x={8} y={52} fontSize="8" fill="var(--text-secondary)">light</text>
        <text x={66} y={92} fontSize="8" fill="var(--text-muted)">50:50</text>

        <line x1={bx - 6} y1={sy(0)} x2={W - 6} y2={sy(0)} stroke="var(--border-strong)" />
        <line x1={bx - 6} y1={sy(1)} x2={W - 6} y2={sy(1)} stroke="var(--text-muted)" strokeDasharray="3 3" />
        {[0, 1, 2].map((g) => (
          <text key={g} x={bx - 9} y={sy(g) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{g}</text>
        ))}
        {bars.map((b, i) => (
          <g key={b.name}>
            <rect x={bx + i * (bw + 14)} y={sy(b.g)} width={bw} height={Math.max(0.5, sy(0) - sy(b.g))} fill={i === 2 ? 'var(--signal)' : 'var(--ch-accent)'} opacity="0.85" />
            <text x={bx + i * (bw + 14) + bw / 2} y={sy(b.g) - 4} fontSize="8" textAnchor="middle" fill="var(--text-primary)">{fmt(b.g)}</text>
            <text x={bx + i * (bw + 14) + bw / 2} y={sy(0) + 11} fontSize="7.5" textAnchor="middle" fill="var(--text-secondary)">{b.name}</text>
          </g>
        ))}
        <text x={bx - 6} y={12} fontSize="8" fill="var(--text-secondary)">g2(0)</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Thermal: <b>2.00</b></span>
        <span>Coherent: <b>1.00</b></span>
        <span>Fock n = {n}: <b>{fmt(g2Fock(n))}</b></span>
      </p>
      <SettledReadout text={`Fock state with ${n} photons: g2 at zero delay ${fmt(g2Fock(n))}.`} />
    </div>
  )
}
