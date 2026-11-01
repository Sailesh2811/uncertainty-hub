import { useState } from 'react'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import { svgStyle } from './deShared.js'
import { variableSplit } from '../../../lib/lab/optics.js'

/**
 * Fig. - a half wave plate and a polarising beam splitter make a variable
 * splitter.
 *
 * Horizontal light, a half wave plate at θ, then a cube that transmits H and
 * reflects V. The transmitted share is cos² 2θ and the reflected share
 * sin² 2θ; they always add to 1.
 */

export default function ObSplitter() {
  const [theta, setTheta] = useState(22.5)
  const t = variableSplit(theta)
  const r = 1 - t

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Half wave plate θ" value={theta} min={0} max={45} step={2.5} onChange={setTheta} aria="Half wave plate angle in degrees" show={(v) => `${v}°`} />
      </div>
      <svg viewBox="0 0 280 150" style={svgStyle(20)} role="img"
        aria-label={`Half wave plate at ${theta} degrees: ${t.toFixed(3)} transmitted, ${r.toFixed(3)} reflected.`}>
        {/* input beam */}
        <line x1={10} y1={60} x2={150} y2={60} stroke="var(--ch-accent)" strokeWidth="3" />
        <text x={12} y={52} fontSize="9" fill="var(--text-secondary)">H in</text>
        {/* wave plate */}
        <rect x={70} y={38} width={6} height={44} fill="var(--surface-soft)" stroke="var(--text-secondary)" />
        <text x={73} y={96} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">θ = {theta}°</text>
        {/* cube */}
        <rect x={130} y={40} width={40} height={40} fill="var(--surface-soft)" stroke="var(--text-secondary)" />
        <line x1={130} y1={80} x2={170} y2={40} stroke="var(--text-secondary)" />
        {/* transmitted and reflected */}
        <line x1={170} y1={60} x2={262} y2={60} stroke="var(--signal)" strokeWidth={0.5 + 5 * t} opacity={t > 0.001 ? 1 : 0.15} />
        <line x1={150} y1={40} x2={150} y2={6} stroke="var(--signal)" strokeWidth={0.5 + 5 * r} opacity={r > 0.001 ? 1 : 0.15} />
        <text x={262} y={52} fontSize="9" textAnchor="end" fill="var(--text-secondary)">H, {t.toFixed(3)}</text>
        <text x={156} y={14} fontSize="9" fill="var(--text-secondary)">V, {r.toFixed(3)}</text>
        <rect x={20} y={118} width={240 * t} height={10} fill="var(--signal)" opacity="0.8" />
        <rect x={20 + 240 * t} y={118} width={240 * r} height={10} fill="var(--ch-accent)" opacity="0.5" />
        <text x={20} y={142} fontSize="8" fill="var(--text-muted)">transmitted</text>
        <text x={260} y={142} fontSize="8" textAnchor="end" fill="var(--text-muted)">reflected</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Transmitted: <b>{t.toFixed(3)}</b></span>
        <span>Reflected: <b>{r.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Half wave plate at ${theta} degrees: ${t.toFixed(3)} transmitted, ${r.toFixed(3)} reflected.`} />
    </div>
  )
}
