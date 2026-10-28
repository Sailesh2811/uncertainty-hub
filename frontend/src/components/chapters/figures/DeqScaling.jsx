import { useState } from 'react'
import { costQuantumRec, costTang, tangCrossover } from '../../../lib/quantum/dequantization.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - three costs against the size of the matrix, on log-log axes.
 *
 * Reading every entry costs mn. The quantum recommendation algorithm is
 * stated as poly(k) polylog(mn); the curve is the stand-in k · log2(mn)². Tang's
 * classical algorithm is k¹² ε⁻¹² log2(mn) (Tang 2019, Section 1.3). Both
 * sampling curves are nearly flat in size; Tang's sits far higher, and drops
 * below "read everything" only past the marked crossover.
 */

const W = 320
const H = 190
const L = 36
const R = 10
const TOP = 12
const B = 30
const XMIN = 6
const XMAX = 36
const YMAX = 40
const sx = (x) => L + ((W - L - R) * (x - XMIN)) / (XMAX - XMIN)
const sy = (y) => H - B - ((H - B - TOP) * Math.min(Math.max(y, 0), YMAX)) / YMAX
const EPS = [0.5, 0.2, 0.1, 0.05]
const XS = Array.from({ length: XMAX - XMIN + 1 }, (_, i) => XMIN + i)
const size = (x) => ({ m: 10 ** (x / 2), n: 10 ** (x / 2) })

export default function DeqScaling() {
  const [k, setK] = useState(10)
  const [eps, setEps] = useState(0.1)
  const line = (f) => XS.map((x, i) => `${i ? 'L' : 'M'} ${sx(x)} ${sy(f(x))}`).join(' ')
  const cross = tangCrossover(k, eps)
  const at12 = { ...size(12), k, eps }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Rank k</span>
          <input type="range" min="1" max="20" step="1" value={k} onChange={(e) => setK(Number(e.target.value))} aria-label="Rank k" aria-valuetext={String(k)} />
          <b>{k}</b>
        </label>
        <div className="fig-dm-row" role="group" aria-label="Precision ε">
          {EPS.map((v) => (
            <button key={v} type="button" className={`fig-dm-chip${v === eps ? ' is-on' : ''}`} aria-pressed={v === eps} onClick={() => setEps(v)}>
              ε = {v}
            </button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '26rem', width: '100%', display: 'block', marginInline: 'auto' }}
        aria-label={`Cost against matrix size. At k ${k} and precision ${eps}, Tang's algorithm costs less than reading the matrix only above about 10 to the ${cross.toFixed(1)} entries.`}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--border)" />
        <line x1={L} y1={TOP} x2={L} y2={H - B} stroke="var(--border)" />
        {[6, 12, 18, 24, 30, 36].map((x) => (
          <text key={x} x={sx(x)} y={H - B + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">10<tspan baselineShift="super" fontSize="6">{x}</tspan></text>
        ))}
        {[0, 10, 20, 30, 40].map((y) => (
          <text key={y} x={L - 4} y={sy(y) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">10<tspan baselineShift="super" fontSize="6">{y}</tspan></text>
        ))}
        <text x={(L + W - R) / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">entries mn (operations on the left)</text>
        <path d={line((x) => x)} fill="none" stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray="5 3" />
        <path d={line((x) => costQuantumRec({ ...size(x), k }))} fill="none" stroke="var(--signal)" strokeWidth="2" />
        <path d={line((x) => costTang({ ...size(x), k, eps }))} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {cross <= XMAX && (
          <>
            <line x1={sx(cross)} y1={TOP} x2={sx(cross)} y2={H - B} stroke="var(--ch-accent)" strokeDasharray="2 3" />
            <text x={sx(cross) - 3} y={TOP + 8} fontSize="8" textAnchor="end" fill="var(--text-muted)">crossover</text>
          </>
        )}
        <text x={sx(XMAX) - 2} y={sy(XMAX) + 12} fontSize="8" textAnchor="end" fill="var(--text-muted)">read all, mn</text>
        <text x={sx(XMAX) - 2} y={sy(costQuantumRec({ ...size(XMAX), k })) - 4} fontSize="8" textAnchor="end" fill="var(--signal)">quantum, k·log₂(mn)²</text>
        <text x={sx(XMIN) + 4} y={sy(costTang({ ...size(XMIN), k, eps })) - 4} fontSize="8" fill="var(--ch-accent)">Tang, k¹²ε⁻¹²log₂(mn)</text>
      </svg>

      <p className="fig-dm-readout">
        <span>At mn = 10<sup>12</sup>: read all <b>10<sup>12</sup></b>, quantum <b>10<sup>{costQuantumRec(at12).toFixed(1)}</sup></b>, Tang <b>10<sup>{costTang(at12).toFixed(1)}</sup></b></span>
        <span>Tang beats reading the matrix above <b>10<sup>{cross.toFixed(1)}</sup></b> entries</span>
      </p>
      <SettledReadout text={`Rank ${k}, precision ${eps}. At 10 to the 12 entries, Tang costs 10 to the ${costTang(at12).toFixed(1)}. Crossover at 10 to the ${cross.toFixed(1)} entries.`} />
    </div>
  )
}
