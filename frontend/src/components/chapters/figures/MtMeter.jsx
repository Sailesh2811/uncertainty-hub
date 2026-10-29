import { useState } from 'react'
import { coherenceFactor, signCorrect } from '../../../lib/sensing/measurementTheory.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { svgStyle, scales, path } from './deShared.js'

/**
 * Fig. - a meter with spread σ reading σz.
 *
 * The pointer lands near +1 when the qubit is |0⟩ and near −1 when it is |1⟩,
 * each with a Gaussian spread σ. Narrow peaks (small σ) separate cleanly: a
 * strong, nearly projective measurement. Wide peaks overlap: a weak one. The
 * readouts give the chance that the sign of one reading names the right
 * state, Φ(1/σ), and the factor exp(−1/(2σ²)) the average coherence keeps.
 */

const W = 300
const H = 140
const SIGMAS = [0.25, 0.5, 1, 1.5, 2, 3, 4]
const gauss = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI))

export default function MtMeter() {
  const [k, setK] = useState(4)
  const sigma = SIGMAS[k]
  const top = gauss(0, 0, Math.max(sigma, 0.5)) * 0.55
  const s = scales({ W, H, padL: 24, x0: -6, x1: 6, y0: 0, y1: top * 1.15 })
  const half = (m) => (x) => 0.5 * gauss(x, m, sigma)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="meter spread σ" value={k} min={0} max={SIGMAS.length - 1} step={1} onChange={setK}
          aria="Meter spread sigma" show={(i) => String(SIGMAS[i])} valueText={`sigma ${sigma}`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Two pointer distributions at plus and minus one with spread ${sigma}. The sign of a reading is right with probability ${signCorrect(sigma).toFixed(3)}.`}>
        <Axes s={s} xTicks={[-4, -2, 0, 2, 4]} xLabel="reading x" fmtX={(t) => (t < 0 ? `−${-t}` : String(t))} />
        <path d={path(half(1), -6, 6, s.sx, s.sy, 300, 0, top * 1.15)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={path(half(-1), -6, 6, s.sx, s.sy, 300, 0, top * 1.15)} fill="none" stroke="var(--signal)" strokeWidth="2" />
        <line x1={s.sx(0)} y1={s.top} x2={s.sx(0)} y2={s.bottom} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={s.sx(2.2)} y={s.top + 10} fontSize="8" fill="var(--ch-accent)">qubit |0⟩</text>
        <text x={s.sx(-5.6)} y={s.top + 10} fontSize="8" fill="var(--signal)">qubit |1⟩</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Sign right, Φ(1/σ): <b>{signCorrect(sigma).toFixed(3)}</b></span>
        <span>Coherence kept, exp(−1/2σ²): <b>{coherenceFactor(sigma).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Spread ${sigma}: the sign is right with probability ${signCorrect(sigma).toFixed(3)}, and the average coherence keeps a factor ${coherenceFactor(sigma).toFixed(3)}.`} />
    </div>
  )
}
