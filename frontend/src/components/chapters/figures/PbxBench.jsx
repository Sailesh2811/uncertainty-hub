import { svgStyle } from './snScales.js'

/**
 * Fig. - The photon bench.
 *
 * A 405 nm pump enters a nonlinear crystal, which splits a few pump photons
 * in each million into pairs at 810 nm. Each photon of a pair passes a
 * filter into a fibre coupler and a single photon detector. The detector
 * pulses reach a coincidence counter, which counts each detector alone
 * (singles) and both within a window τ (coincidences).
 */

const W = 320
const H = 170

function Box({ x, y, w, h, label, sub }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="3" fill="var(--surface-soft)" stroke="var(--border-strong)" />
      <text x={x + w / 2} y={y + h / 2 + (sub ? -1 : 3)} fontSize="8" textAnchor="middle" fill="var(--text-primary)">{label}</text>
      {sub && <text x={x + w / 2} y={y + h / 2 + 9} fontSize="7" textAnchor="middle" fill="var(--text-muted)">{sub}</text>}
    </g>
  )
}

export default function PbxBench() {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
      aria-label="A 405 nm pump laser feeds a crystal that makes photon pairs at 810 nm. Each photon goes through a filter and a fibre coupler to a single photon detector, and both detectors feed a coincidence counter with a window tau.">
      <Box x={6} y={66} w={46} h={28} label="pump" sub="405 nm" />
      <line x1={52} y1={80} x2={84} y2={80} stroke="var(--ch-accent, var(--accent))" strokeWidth="2" />
      <rect x={84} y={68} width={18} height={24} fill="var(--surface-muted)" stroke="var(--text-secondary)" transform="rotate(-10 93 80)" />
      <text x={93} y={106} fontSize="7" textAnchor="middle" fill="var(--text-muted)">crystal</text>
      <line x1={102} y1={78} x2={160} y2={34} stroke="var(--text-secondary)" strokeWidth="1.4" />
      <line x1={102} y1={82} x2={160} y2={126} stroke="var(--text-secondary)" strokeWidth="1.4" />
      <text x={128} y={46} fontSize="7" fill="var(--text-muted)">810 nm</text>
      <text x={128} y={122} fontSize="7" fill="var(--text-muted)">810 nm</text>
      <Box x={160} y={22} w={34} h={24} label="filter" />
      <Box x={160} y={114} w={34} h={24} label="filter" />
      <line x1={194} y1={34} x2={214} y2={34} stroke="var(--text-secondary)" />
      <line x1={194} y1={126} x2={214} y2={126} stroke="var(--text-secondary)" />
      <Box x={214} y={20} w={34} h={28} label="D1" sub="herald" />
      <Box x={214} y={112} w={34} h={28} label="D2" sub="idler" />
      <path d="M248 34 H270 V70" fill="none" stroke="var(--border-strong)" strokeDasharray="3 2" />
      <path d="M248 126 H270 V96" fill="none" stroke="var(--border-strong)" strokeDasharray="3 2" />
      <Box x={252} y={70} w={64} h={26} label="coincidences" sub="window τ" />
      <text x={W / 2} y={H - 4} fontSize="7" textAnchor="middle" fill="var(--text-muted)">singles N1, N2 and coincidences Nc, counted for a time T</text>
    </svg>
  )
}
