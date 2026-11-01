import { useState } from 'react'
import { PIN_DEFAULT, coherentSnr, dbmToW, db } from '../../../lib/comm/receivers.js'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { svgStyle, scales, path } from './deShared.js'
import { num } from './rxShared.js'

/**
 * Fig. - A homodyne receiver's signal to noise ratio against local
 * oscillator power, for a −40 dBm signal at 10 Gb/s. Mixing with a strong
 * LO multiplies the signal current; once the LO's own shot noise swamps the
 * thermal noise, the SNR stops rising at the shot-noise limit ηPs/(hνΔf).
 */

const W = 280
const H = 170
const PS = -40

export default function RxCoherent() {
  const [lo, setLo] = useState(-20)
  const ps = dbmToW(PS)
  const snrDb = (x) => db(coherentSnr(PIN_DEFAULT, ps, dbmToW(x)).snr)
  const c = coherentSnr(PIN_DEFAULT, ps, dbmToW(lo))
  const s = scales({ W, H, padL: 26, padR: 10, padT: 10, padB: 26, x0: -30, x1: 10, y0: 0, y1: 24 })

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="LO power" value={lo} min={-30} max={10} step={5} onChange={setLo}
          aria="Local oscillator power in dBm" show={(v) => `${num(v, 0)} dBm`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`With the local oscillator at ${lo} dBm the SNR is ${num(db(c.snr), 2)} dB, against a limit of ${num(db(c.limit), 2)} dB.`}>
        <Axes s={s} xTicks={[-30, -20, -10, 0, 10]} fmtX={(t) => (t < 0 ? `−${-t}` : String(t))} yTicks={[0, 10, 20]} xLabel="LO power (dBm)" yLabel="SNR (dB)" />
        <line x1={s.left} y1={s.sy(db(c.limit))} x2={s.right} y2={s.sy(db(c.limit))} stroke="var(--text-secondary)" strokeDasharray="3 3" />
        <text x={s.left + 4} y={s.sy(db(c.limit)) - 3} fontSize="7.5" fill="var(--text-secondary)">shot-noise limit</text>
        <path d={path(snrDb, -30, 10, s.sx, s.sy, 160)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <circle cx={s.sx(lo)} cy={s.sy(db(c.snr))} r="3.5" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>SNR: <b>{num(db(c.snr), 2)} dB</b></span>
        <span>Limit: <b>{num(db(c.limit), 2)} dB</b></span>
        <span>LO shot noise over thermal noise: <b>{num(c.shot / c.thermal, 2)}</b></span>
      </p>
    </div>
  )
}
