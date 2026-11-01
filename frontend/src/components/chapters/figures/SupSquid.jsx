import { useState } from 'react'
import { squidIc, tunableF01 } from '../../../lib/materials/superconductivity.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'
import { SQUID_EJ, SQUID_EC, SQUID_ASYM } from './supShared.js'

/**
 * Fig. - A SQUID, and the transmon that uses one.
 *
 * Left: the critical current of a DC SQUID over 2Ic0 against applied flux,
 * √(cos²(πΦ/Φ0) + d² sin²(πΦ/Φ0)). Right: a transmon whose junction is that
 * SQUID, EJΣ = 20 GHz and EC = 0.25 GHz, f01 from transmonMath; the curve
 * stops where EJ/EC falls below 10 and the closed form no longer holds.
 */

export default function SupSquid() {
  const [d, setD] = useState(0)
  const a = scales({ W: 150, H: 160, padL: 24, padR: 8, padT: 10, padB: 26, x0: -1, x1: 1, y0: 0, y1: 1.05 })
  const b0 = scales({ W: 150, H: 160, padL: 24, padR: 8, padT: 10, padB: 26, x0: -1, x1: 1, y0: 0, y1: 7 })
  const b = { ...b0, sx: (v) => 150 + b0.sx(v), left: 150 + b0.left, right: 150 + b0.right }
  let fPath = ''
  let pen = false
  for (let k = 0; k <= 200; k += 1) {
    const phi = -1 + (2 * k) / 200
    const f = tunableF01(SQUID_EJ, SQUID_EC, phi, d)
    if (f == null) {
      pen = false
    } else {
      fPath += `${pen ? 'L' : 'M'}${b.sx(phi).toFixed(1)} ${b.sy(f).toFixed(1)}`
      pen = true
    }
  }
  const half = tunableF01(SQUID_EJ, SQUID_EC, 0.5, d)
  const fmtPhi = (v) => (v === 0 ? '0' : v < 0 ? '−1' : '1')
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Asymmetry" options={SQUID_ASYM.map((v) => ({ value: v, label: `d = ${v}` }))} value={d} onChange={setD} />
      </div>
      <svg viewBox="0 0 300 160" style={svgStyle(22)} role="img"
        aria-label={`SQUID with asymmetry ${d}: at half a flux quantum the critical current is ${num(squidIc(0.5, d), 3)} of its maximum.`}>
        <Axes s={a} xTicks={[-1, 0, 1]} fmtX={fmtPhi} yTicks={[0, 0.5, 1]} xLabel="Φ/Φ0" yLabel="Ic/2Ic0" />
        <path d={path((p) => squidIc(p, d), -1, 1, a.sx, a.sy, 200)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <Axes s={b} xTicks={[-1, 0, 1]} fmtX={fmtPhi} yTicks={[0, 2, 4, 6]} xLabel="Φ/Φ0" yLabel="f01 (GHz)" />
        <path d={fPath} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
      </svg>
      <p className="fig-dm-readout">
        <span>Ic/2Ic0 at half a quantum: <b>{num(squidIc(0.5, d), 3)}</b></span>
        <span>f01 at zero flux: <b>{num(tunableF01(SQUID_EJ, SQUID_EC, 0, d), 3)}</b> GHz</span>
        <span>f01 at half a quantum: <b>{half == null ? 'not a transmon' : `${num(half, 3)} GHz`}</b></span>
      </p>
    </div>
  )
}
