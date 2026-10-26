import { useState } from 'react'
import { crGate, crTimeNs } from '../../../lib/quantum/pulses.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - cross-resonance, plain and echoed.
 *
 * The drive on the control at the target's frequency makes a ZX term, the
 * one wanted, plus unwanted IX, ZI and ZZ terms. The rates here are
 * illustrative, not a device's: ZX 2 MHz, ZZ 0.1 MHz, and IX and ZI set by
 * the reader. The plain pulse runs 125 ns. The echo splits it in two, flips
 * the drive sign for the second half and brackets that half with X on the
 * control. The bars are the average gate fidelity to exp(−iπ/4 ZX).
 */

const ZX = 2
const ZZ = 0.1

function Bar({ label, value, y }) {
  const w = 200 * Math.max(0, (value - 0.5) / 0.5)
  return (
    <g>
      <text x="0" y={y + 11} fontSize="9" fill="var(--text-secondary)">{label}</text>
      <rect x="70" y={y} width="200" height="14" fill="var(--surface-soft)" stroke="var(--border)" />
      <rect x="70" y={y} width={w} height="14" fill="var(--ch-accent)" />
      <text x="274" y={y + 11} fontSize="9" fill="var(--text-primary)">{value.toFixed(4)}</text>
    </g>
  )
}

export default function PulseCrossRes() {
  const [ix, setIx] = useState(1)
  const [zi, setZi] = useState(0.5)
  const plain = crGate({ zx: ZX, ix, zi, zz: ZZ })
  const echo = crGate({ zx: ZX, ix, zi, zz: ZZ, echo: true })

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>IX rate</span>
          <input type="range" min="0" max="2" step="0.1" value={ix} onChange={(e) => setIx(Number(e.target.value))}
            aria-label="IX rate in megahertz" aria-valuetext={`${ix.toFixed(1)} MHz`} />
          <b>{ix.toFixed(1)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>ZI rate</span>
          <input type="range" min="0" max="1" step="0.1" value={zi} onChange={(e) => setZi(Number(e.target.value))}
            aria-label="ZI rate in megahertz" aria-valuetext={`${zi.toFixed(1)} MHz`} />
          <b>{zi.toFixed(1)}</b>
        </label>
      </div>
      <svg viewBox="0 0 320 150" role="img" style={{ maxWidth: 400, width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`Echoed cross-resonance sequence. Fidelity to ZX90: plain ${plain.fidelity.toFixed(4)}, echoed ${echo.fidelity.toFixed(4)}.`}>
        <text x="0" y="16" fontSize="9" fill="var(--text-secondary)">control</text>
        <text x="0" y="46" fontSize="9" fill="var(--text-secondary)">target</text>
        <line x1="44" x2="316" y1="13" y2="13" stroke="var(--border-strong)" />
        <line x1="44" x2="316" y1="43" y2="43" stroke="var(--border-strong)" />
        <rect x="50" y="4" width="100" height="18" fill="var(--ch-accent)" opacity="0.85" />
        <text x="100" y="16" fontSize="9" textAnchor="middle" fill="var(--on-accent)">CR+, first half</text>
        <rect x="156" y="4" width="22" height="18" fill="none" stroke="var(--text-primary)" />
        <text x="167" y="16" fontSize="9" textAnchor="middle" fill="var(--text-primary)">X</text>
        <rect x="184" y="4" width="100" height="18" fill="var(--surface-soft)" stroke="var(--ch-accent)" strokeDasharray="4 2" />
        <text x="234" y="16" fontSize="9" textAnchor="middle" fill="var(--ch-accent-text)">CR−, drive flipped</text>
        <rect x="290" y="4" width="22" height="18" fill="none" stroke="var(--text-primary)" />
        <text x="301" y="16" fontSize="9" textAnchor="middle" fill="var(--text-primary)">X</text>
        <text x="160" y="64" fontSize="8" textAnchor="middle" fill="var(--text-muted)">two halves of {(crTimeNs(ZX) / 2).toFixed(1)} ns; ZX {ZX} MHz, ZZ {ZZ} MHz (illustrative)</text>
        <g transform="translate(0, 82)">
          <Bar label="plain" value={plain.fidelity} y={0} />
          <Bar label="echoed" value={echo.fidelity} y={26} />
          <text x="70" y="56" fontSize="8" fill="var(--text-muted)">fidelity to ZX90, bar from 0.5 to 1</text>
        </g>
      </svg>
      <p className="fig-dm-readout">
        <span>plain: <b>{plain.fidelity.toFixed(4)}</b></span>
        <span>echoed: <b>{echo.fidelity.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`IX ${ix.toFixed(1)} and ZI ${zi.toFixed(1)} megahertz: plain fidelity ${plain.fidelity.toFixed(4)}, echoed ${echo.fidelity.toFixed(4)}.`} />
    </div>
  )
}
