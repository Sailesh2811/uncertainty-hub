import { DETECTORS, cutoffWavelength } from '../../../lib/materials/bands.js'
import { svgStyle } from './deShared.js'

/**
 * Fig. - Which detector sees which light.
 *
 * A wavelength axis from 400 to 2000 nm. Each bar runs from the left edge to
 * the cutoff wavelength hc/Eg of its material, past which a photon carries
 * less than the gap and is not absorbed. Ticks mark three wavelengths quantum
 * labs use: 780 nm (rubidium), 1310 nm and 1550 nm (fibre telecom bands).
 */

const BT_LINES = [780, 1310, 1550]
const ORDER = ['GaAs', 'Si', 'InGaAs', 'Ge']

export default function BtDetectors() {
  const W = 300
  const left = 70
  const right = W - 12
  const sx = (l) => left + ((right - left) * (l - 400)) / 1600
  const rowH = 26
  const top = 14
  const H = top + ORDER.length * rowH + 34
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img" aria-label="Detection ranges: gallium arsenide to 873 nanometres, silicon to 1107, indium gallium arsenide to 1653, germanium to 1879.">
      {BT_LINES.map((l) => (
        <g key={l}>
          <line x1={sx(l)} y1={top - 4} x2={sx(l)} y2={top + ORDER.length * rowH} stroke="var(--signal)" strokeDasharray="2 3" />
          <text x={sx(l)} y={top + ORDER.length * rowH + 22} fontSize="7.5" textAnchor="middle" fill="var(--text-secondary)">{l}</text>
        </g>
      ))}
      {ORDER.map((k, i) => {
        const cut = cutoffWavelength(DETECTORS[k].Eg)
        const y = top + i * rowH
        return (
          <g key={k}>
            <text x={left - 6} y={y + 12} fontSize="8" textAnchor="end" fill="var(--text-secondary)">{k}</text>
            <rect x={left} y={y + 3} width={sx(cut) - left} height={13} fill="var(--ch-accent)" fillOpacity="0.4" />
            <text x={sx(cut) + 3} y={y + 12} fontSize="7.5" fill="var(--text-muted)">{Math.round(cut)}</text>
          </g>
        )
      })}
      <line x1={left} y1={top + ORDER.length * rowH + 4} x2={right} y2={top + ORDER.length * rowH + 4} stroke="var(--border-strong)" />
      {[400, 800, 1200, 1600, 2000].map((l) => (
        <text key={l} x={sx(l)} y={top + ORDER.length * rowH + 13} fontSize="7.5" textAnchor="middle" fill="var(--text-muted)">{l}</text>
      ))}
      <text x={right} y={H - 2} fontSize="8" textAnchor="end" fill="var(--text-secondary)">wavelength (nm)</text>
    </svg>
  )
}
