import { shannon, fromDb, snrForSer, dB, shannonSnr, FORMATS } from '../../../lib/comm/transmitters.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - The Shannon limit and where uncoded formats sit.
 *
 * The curve is log₂(1 + SNR), the most bits per second per hertz any code can
 * carry without errors. Each dot is a format at the SNR where its symbol
 * error rate falls to 10⁻³; the horizontal gap to the curve is what coding
 * can still win, close to 6 dB for QPSK, 16-QAM and 64-QAM.
 */

const W = 280
const H = 160
const ROWS = ['bpsk', 'qpsk', 'qam16', 'qam64']

const SHANNON_ROWS = ROWS.map((k) => {
  const need = snrForSer(k, 1e-3)
  const bits = Math.log2(FORMATS[k].M)
  const limit = dB(shannonSnr(bits))
  return { key: k, name: FORMATS[k].name, bits, need, limit, gap: need - limit }
})

export default function TxShannon() {
  const s = scales({ W, H, padL: 26, padR: 8, padT: 10, padB: 26, x0: -5, x1: 30, y0: 0, y1: 10 })
  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Shannon limit, with ${SHANNON_ROWS.map((r) => `${r.name} at ${num(r.need, 1)} decibels, ${num(r.gap, 1)} decibels from the limit`).join('; ')}.`}>
        <Axes s={s} xTicks={[-5, 0, 5, 10, 15, 20, 25, 30]} fmtX={(t) => (t < 0 ? `−${-t}` : String(t))} yTicks={[0, 2, 4, 6, 8, 10]} xLabel="SNR (dB)" yLabel="bits per second per hertz" />
        <path d={path((x) => shannon(fromDb(x)), -5, 30, s.sx, s.sy, 200)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        {SHANNON_ROWS.map((r) => (
          <g key={r.key}>
            <line x1={s.sx(r.limit)} y1={s.sy(r.bits)} x2={s.sx(r.need)} y2={s.sy(r.bits)} stroke="var(--text-secondary)" strokeDasharray="3 2" />
            <circle cx={s.sx(r.need)} cy={s.sy(r.bits)} r="3" fill="var(--text-primary)" />
            <text x={s.sx(r.need) + 4} y={s.sy(r.bits) + 3} fontSize="8" fill="var(--text-secondary)">{r.name}</text>
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        {SHANNON_ROWS.map((r) => <span key={r.key}>{r.name}: <b>{num(r.gap, 1)} dB</b> from the limit</span>)}
      </p>
    </div>
  )
}
