import { useState } from 'react'
import { channelEta, plob, tgw, decoyBb84, twinField } from '../../../lib/qcomm/links.js'
import { svgStyle, logScale } from './snScales.js'
import { Chips, Pow10 } from './snShared.jsx'
import { rateText, pct } from './qlShared.js'

/**
 * Fig. - Key per pulse against fibre length, against the bounds.
 *
 * PLOB (−log2(1 − η)) and TGW (log2((1 + η)/(1 − η))) for 0.2 dB/km fibre,
 * the decoy BB84 rate at modern parameters, and the twin-field model, on a
 * log axis from 10⁻¹² to 1. The bounds and decoy BB84 fall 10 dB per 50 km;
 * the twin-field line falls half as fast, crosses PLOB at 235 km and ends at
 * 676 km, twice the 338 km reach of decoy BB84.
 */

const W = 300
const H = 200
const Y0 = 1e-12
const Y1 = 1
const L1 = 700

const left = 30
const right = W - 40
const top = 8
const bottom = H - 26
const sx = (v) => left + ((right - left) * v) / L1
const sy = logScale(Y0, Y1, bottom, top)

function line(f, from = 2) {
  let d = ''
  let open = false
  for (let v = from; v <= L1; v += 7) {
    const r = f(v)
    if (!(r > Y0)) { open = false; continue }
    d += `${open ? 'L' : 'M'}${sx(v).toFixed(1)} ${sy(Math.min(Y1, r)).toFixed(1)}`
    open = true
  }
  return d
}

// Computed once, on first render: the twin-field and decoy curves optimise
// μ at every sample.
let PATHS = null
const paths = () => {
  if (!PATHS) {
    PATHS = {
      plob: line((v) => plob(channelEta(v))),
      tgw: line((v) => tgw(channelEta(v))),
      decoy: line((v) => decoyBb84(v).rate),
      tf: line((v) => twinField(v).rate),
    }
  }
  return PATHS
}

export default function QlRates() {
  const [L, setL] = useState(200)
  const P = paths()
  const eta = channelEta(L)
  const d = decoyBb84(L).rate
  const t = twinField(L).rate
  const labelY = (r) => sy(Math.max(Y0, Math.min(Y1, r)))
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Fibre length" options={[100, 200, 300, 400].map((v) => ({ value: v, label: `${v} km` }))} value={L} onChange={setL} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`At ${L} km: PLOB bound ${rateText(plob(eta))}, decoy BB84 ${rateText(d)}, twin field ${rateText(t)} secret bits per pulse.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[-12, -9, -6, -3, 0].map((e) => <Pow10 key={e} x={left - 4} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">secret bits per pulse</text>
        {[0, 100, 200, 300, 400, 500, 600, 700].map((v) => (
          <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">fibre length (km)</text>
        <path d={P.tgw} fill="none" stroke="var(--text-muted)" strokeWidth="1" strokeDasharray="1 2" />
        <path d={P.plob} fill="none" stroke="var(--text-primary)" strokeWidth="1.2" />
        <path d={P.decoy} fill="none" stroke="var(--text-secondary)" strokeWidth="1.2" strokeDasharray="4 2" />
        <path d={P.tf} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <text x={right + 3} y={labelY(tgw(channelEta(L1))) - 3} fontSize="7" fill="var(--text-muted)">TGW</text>
        <text x={right + 3} y={labelY(plob(channelEta(L1))) + 6} fontSize="7" fill="var(--text-primary)">PLOB</text>
        <text x={right + 3} y={labelY(twinField(L1 - 30).rate)} fontSize="7" fill="var(--ch-accent, var(--accent))">twin field</text>
        <text x={sx(338) + 3} y={bottom - 4} fontSize="7" fill="var(--text-secondary)">decoy BB84</text>
        <line x1={sx(L)} y1={top} x2={sx(L)} y2={bottom} stroke="var(--border-strong)" />
      </svg>
      <p className="fig-dm-readout">
        <span>η: <b>{rateText(eta)}</b></span>
        <span>PLOB: <b>{rateText(plob(eta))}</b></span>
        <span>Decoy BB84: <b>{rateText(d)}</b> ({d > 0 ? pct(d / plob(eta)) : 'no key'} of PLOB)</span>
        <span>Twin field: <b>{rateText(t)}</b></span>
      </p>
    </div>
  )
}
