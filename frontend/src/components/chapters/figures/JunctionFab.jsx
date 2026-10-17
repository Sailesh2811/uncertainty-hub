import { useState } from 'react'
import { icFromArea, rnFromIc } from './scMath.js'
import { ejFromIc } from './transmonMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — The junction is made by evaporating twice through one stencil.
 *
 * Shadow evaporation: a resist stencil with a suspended bridge, aluminium
 * evaporated from one angle, a nanometre of oxide grown in the chamber, then
 * aluminium from the opposite angle. The two films overlap only under the
 * bridge, and that overlap is the junction. The reader drags the side length
 * and watches I_c, and so E_J, follow the area. Nothing else on the chip is
 * this sensitive to a few nanometres.
 */
export default function JunctionFab() {
  const [side, setSide] = useState(150)
  const [step, setStep] = useState(3)
  const ic = icFromArea(side)
  const rn = rnFromIc(ic)
  const ej = ejFromIc(ic)

  const STEPS = [
    'Pattern a resist stencil with a narrow suspended bridge.',
    'Evaporate aluminium from the left. The bridge casts a shadow: a gap in the film.',
    'Let oxygen into the chamber for a few minutes. About a nanometre of aluminium oxide grows on the film.',
    'Evaporate aluminium from the right. The second film lands offset and overlaps the first only under the bridge. That overlap, metal / oxide / metal, is the junction.',
  ]
  // Film geometry in the drawing, in px, for the cross section.
  const shift = 22

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1fr)', gap: 14 }}>
      <div>
        <svg viewBox="0 0 220 120" role="img" aria-label="Cross section of double angle evaporation" style={{ width: '100%', display: 'block' }}>
          <rect x="0" y="95" width="220" height="20" fill="var(--surface-muted)" stroke="var(--border-strong)" strokeWidth="0.8" />
          <text x="110" y="109" textAnchor="middle" fontSize="8" fill="var(--text-muted)">sapphire or silicon</text>
          {/* resist with bridge */}
          <path d="M20 95 v-40 h40 v40 M160 95 v-40 h40 v40" fill="none" stroke="var(--text-muted)" strokeWidth="1" strokeDasharray="3 2" />
          <rect x="95" y="40" width="30" height="8" fill="var(--surface-soft)" stroke="var(--text-muted)" strokeWidth="1" />
          <text x="110" y="34" textAnchor="middle" fontSize="7.5" fill="var(--text-muted)">bridge</text>
          {/* film 1 */}
          {step >= 1 && (<>
            <rect x={60} y={89} width={50 - shift / 2 - 4} height={6} fill="var(--accent)" opacity="0.85" />
            <rect x={110 + shift / 2 + 4} y={89} width={50 - shift / 2 - 4} height={6} fill="var(--accent)" opacity="0.35" />
            <line x1="10" y1="10" x2="80" y2="80" stroke="var(--accent)" strokeWidth="1" strokeDasharray="2 2" />
          </>)}
          {/* oxide */}
          {step >= 2 && <rect x={60} y={87} width={50 - shift / 2 - 4} height={2} fill="var(--gate-z-stroke)" />}
          {/* film 2 */}
          {step >= 3 && (<>
            <rect x={60 + shift} y={81} width={50 - shift / 2 - 4} height={6} fill="var(--accent-strong)" opacity="0.9" />
            <line x1="210" y1="10" x2="140" y2="80" stroke="var(--accent-strong)" strokeWidth="1" strokeDasharray="2 2" />
            <rect x={60 + shift} y={81} width={50 - shift / 2 - 4 - shift} height={14} fill="none" stroke="var(--danger)" strokeWidth="1.2" />
            <text x={60 + shift + 8} y={76} fontSize="7.5" fontWeight="700" fill="var(--danger)">junction</text>
          </>)}
        </svg>
        <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
          {STEPS.map((_, i) => (
            <button key={i} type="button" onClick={() => setStep(i)} aria-pressed={step === i} style={{
              flex: 1, padding: '4px 0', borderRadius: 7, cursor: 'pointer', fontSize: 11, fontWeight: 700, fontFamily: 'var(--font-mono)',
              border: `1px solid ${step === i ? 'var(--accent)' : 'var(--border)'}`, background: step === i ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)', color: step === i ? 'var(--accent-strong)' : 'var(--text-secondary)',
            }}>{i + 1}</button>
          ))}
        </div>
        <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--text-secondary)', minHeight: 48 }}>{STEPS[step]}</p>
      </div>

      <div>
        <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>
          <span>Junction side</span><span className="font-mono" style={{ color: 'var(--text-secondary)' }}>{side} nm</span>
        </label>
        <input type="range" min={80} max={300} step={5} value={side} onChange={(e) => setSide(Number(e.target.value))} aria-label="Junction side length" aria-valuetext={`${side} nanometres`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
          {[['Area', `${(side * side / 1e6).toFixed(3)} µm²`], ['Ic', `${ic.toFixed(1)} nA`], ['Rn at room temp', `${rn.toFixed(1)} kΩ`], ['EJ', `${ej.toFixed(1)} GHz`]].map(([k, v]) => (
            <div key={k} className="value-card"><span className="value-label">{k}</span><p className="font-mono" style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{v}</p></div>
          ))}
        </div>
        <SettledReadout text={`Side ${side} nanometres: Ic ${ic.toFixed(1)} nanoamps, Rn ${rn.toFixed(1)} kilohms, EJ ${ej.toFixed(1)} gigahertz.`} />
        <p style={{ margin: '8px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>
          Ic scales with area at about 1 µA per µm². Ic × Rn is fixed by aluminium's gap at 0.28 mV, so a probe of the room temperature resistance tells the fab what EJ it made before anything is cooled.
        </p>
      </div>
    </div>
  )
}
