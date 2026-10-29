import { useState } from 'react'
import { coherentDist, fockDist, thermalDist, hbt } from '../../../lib/sensing/photodetection.js'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import { svgStyle } from './deShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a Hanbury Brown and Twiss measurement of g2 with click detectors.
 *
 * The light meets a 50:50 beam splitter with a click detector on each output,
 * efficiency 0.5 each. g2 as measured is the coincidence probability divided
 * by the product of the two singles. A single photon goes one way, so it
 * never makes a coincidence: only dark counts do. A weak coherent beam gives
 * 1, thermal light close to 2.
 */

const STATES = [
  { value: 'single', label: 'One photon' },
  { value: 'coherent', label: 'Coherent, n̄ = 0.1' },
  { value: 'thermal', label: 'Thermal, n̄ = 0.1' },
]

const ETA = 0.5
const dist = (id) => (id === 'single' ? fockDist(1) : id === 'coherent' ? coherentDist(0.1) : thermalDist(0.1, 80))
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
const pow10 = (e) => `10${String(e).split('').map((c) => SUP[c]).join('')}`

function Pow({ v }) {
  if (v === 0) return <>0</>
  const [m, e] = v.toExponential(2).split('e')
  return <>{m} × 10<sup>{e.replace('-', '−').replace('+', '')}</sup></>
}

export default function QdHbt() {
  const [id, setId] = useState('single')
  const [darkExp, setDarkExp] = useState(-4)
  const dark = darkExp <= -8 ? 0 : 10 ** darkExp
  const r = hbt(dist(id), ETA, dark)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Input light" options={STATES} value={id} onChange={setId} />
        <OsSlider label="Dark count per window" value={darkExp} min={-8} max={-3} step={1} onChange={setDarkExp}
          aria="Dark count probability per window, as a power of ten" show={(e) => (e <= -8 ? 'none' : pow10(e))}
          valueText={darkExp <= -8 ? 'none' : `ten to the minus ${-darkExp}`} />
      </div>

      <svg viewBox="0 0 240 110" style={svgStyle(16)} role="img" aria-label="Light enters a 50:50 beam splitter. One output goes to detector 1, the other to detector 2. A coincidence counter compares their clicks.">
        <line x1="10" y1="55" x2="100" y2="55" stroke="var(--ch-accent)" strokeWidth="2" />
        <text x="10" y="47" fontSize="9" fill="var(--text-secondary)">light</text>
        <rect x="92" y="47" width="16" height="16" fill="none" stroke="var(--text-primary)" transform="rotate(45 100 55)" />
        <line x1="100" y1="55" x2="190" y2="55" stroke="var(--ch-accent)" strokeWidth="1.5" />
        <line x1="100" y1="55" x2="100" y2="12" stroke="var(--ch-accent)" strokeWidth="1.5" />
        <rect x="190" y="45" width="24" height="20" rx="3" fill="var(--surface-soft)" stroke="var(--border-strong)" />
        <text x="202" y="58" fontSize="9" textAnchor="middle" fill="var(--text-primary)">D2</text>
        <rect x="88" y="2" width="24" height="12" rx="3" fill="var(--surface-soft)" stroke="var(--border-strong)" />
        <text x="100" y="11" fontSize="8" textAnchor="middle" fill="var(--text-primary)">D1</text>
        <text x="150" y="98" fontSize="9" textAnchor="middle" fill="var(--text-secondary)">coincidence: both click</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Each single: <b>{r.p1.toFixed(4)}</b></span>
        <span>Coincidence: <b><Pow v={r.pc} /></b></span>
        <span>g2 measured: <b>{r.g2.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`${id}, dark ${dark === 0 ? 'none' : pow10(darkExp)}: g2 measured ${r.g2.toFixed(4)}.`} />
    </div>
  )
}
