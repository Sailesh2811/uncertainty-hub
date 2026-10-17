import { useState } from 'react'
import MathText from '../MathText.jsx'
import GuidedExperiments from './GuidedExperiments.jsx'
import { design, fmtFreq } from '../chapters/figures/transmonMath.js'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

const DEFAULT_IC = 25
const DEFAULT_C = 80

// Design a transmon from the two things a fab actually controls: the junction's
// critical current (set by its area and oxide) and the shunt capacitance (set
// by the pad geometry). Everything a device physicist quotes follows from
// those two numbers, and the reader watches it follow.
//
// This is the analysis layer of Qiskit Metal without the field solver: the
// closed forms of Koch et al. 2007, which is what Metal's LOM analysis
// reports too. What it cannot do is tell you the capacitance of a drawn pad;
// that needs an electromagnetic simulation, and part 5 says so.

const PRESETS = [
  { label: 'IBM style', ic: 25, c: 80 },
  { label: 'Google Sycamore style', ic: 30, c: 90 },
  { label: 'Too small a junction', ic: 6, c: 80 },
  { label: 'Cooper pair box', ic: 4, c: 8 },
]

function Stat({ k, v, note, tone }) {
  return (
    <div className="value-card">
      <span className="value-label">{k}</span>
      <p className="font-mono" style={{ margin: 0, fontSize: 16, fontWeight: 800, color: tone || 'var(--text-primary)' }}>{v}</p>
      {note && <p style={{ margin: '3px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>{note}</p>}
    </div>
  )
}

export default function TransmonDesignLab({ lesson }) {
  const [ic, setIc] = useState(DEFAULT_IC)
  const [c, setC] = useState(DEFAULT_C)
  const d = design(ic, c)
  const tone = d.regime.key === 'transmon' ? 'var(--accent-strong)' : d.regime.key === 'edge' ? 'var(--gate-z-stroke)' : 'var(--danger)'
  const inBand = d.f01 >= 4 && d.f01 <= 6

  const slider = (label, unit, spokenUnit, value, set, min, max, step) => (
    <div>
      <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
        <span>{label}</span>
        <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>{value} {unit}</span>
      </label>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} aria-label={label} aria-valuetext={`${value} ${spokenUnit}`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="section-heading">
        <p className="section-eyebrow">Transmon Design Lab</p>
        <h3 className="section-title">Two knobs, one qubit</h3>
        <p className="section-subtitle">Set the junction and the capacitor. Read off the qubit that would come out of the fab.</p>
      </div>

      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Move one slider at a time and read the regime line before the numbers." />

      <div className="soft-panel p-4" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Try: lower Ic until the regime line leaves the transmon regime, then watch the charge dispersion.
          </p>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => { setIc(DEFAULT_IC); setC(DEFAULT_C) }}
            disabled={ic === DEFAULT_IC && c === DEFAULT_C}
          >
            Reset
          </button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {PRESETS.map((p) => (
            <button key={p.label} type="button" onClick={() => { setIc(p.ic); setC(p.c) }} aria-pressed={ic === p.ic && c === p.c} style={{
              padding: '5px 11px', borderRadius: 9, cursor: 'pointer', fontSize: 12, fontWeight: 700,
              border: `1px solid ${ic === p.ic && c === p.c ? 'var(--accent)' : 'var(--border)'}`,
              background: ic === p.ic && c === p.c ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
              color: ic === p.ic && c === p.c ? 'var(--accent-strong)' : 'var(--text-secondary)',
            }}>{p.label}</button>
          ))}
        </div>
        <div className="lab-grid">
          {slider('Junction critical current Ic', 'nA', 'nanoamps', ic, setIc, 2, 60, 1)}
          {slider('Shunt capacitance C', 'fF', 'femtofarads', c, setC, 5, 150, 1)}
        </div>
        <SettledReadout
          text={`Ic ${ic} nanoamps, C ${c} femtofarads: EJ over EC ${d.ratio.toFixed(1)}, ${d.regime.label}. f01 ${d.f01.toFixed(2)} gigahertz, ${inBand ? 'inside' : 'outside'} the 4 to 6 gigahertz band.`}
        />
        <div style={{ padding: '10px 12px', borderRadius: 10, border: `1px solid ${tone}`, background: 'var(--surface-soft)' }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 800, color: tone }}>
            E<sub>J</sub>/E<sub>C</sub> = {d.ratio.toFixed(1)} · {d.regime.label}
          </p>
          <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>{d.regime.note}</p>
        </div>
      </div>

      <div className="section-grid" data-columns="3">
        <Stat k="EJ" v={`${d.ej.toFixed(2)} GHz`} note="Φ₀ Ic / 2π. Bigger junction, bigger E_J." />
        <Stat k="EC" v={`${(d.ec * 1000).toFixed(0)} MHz`} note="e² / 2C. Bigger pad, smaller E_C." />
        <Stat k="f01" v={`${d.f01.toFixed(2)} GHz`} tone={inBand ? 'var(--accent-strong)' : 'var(--danger)'} note={inBand ? 'Inside the 4 to 6 GHz band the control electronics expect.' : 'Outside the 4 to 6 GHz band: the amplifiers and filters will not fit.'} />
        <Stat k="Anharmonicity" v={`${(d.alpha * 1000).toFixed(0)} MHz`} note="f12 − f01 ≈ −EC. Sets the shortest gate that still picks one rung." />
        <Stat k="Charge dispersion" v={fmtFreq(d.dispersion)} tone={tone} note="How far f01 wanders with stray charge. Below ~10 kHz nobody notices." />
        <Stat k="Fastest clean gate" v={`${Math.round(1000 / (Math.abs(d.alpha) * 1000) * 4)} ns`} note="Roughly 4 / |α|: a shorter pulse spreads into the 1→2 line." />
      </div>

      <div className="soft-panel p-4">
        <p className="section-eyebrow" style={{ marginBottom: 6 }}>The formulas the lab is running</p>
        {/* Four formulas that wrap, not one line that scrolled sideways on a
            phone inside a box the keyboard could not reach. */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 28px' }}>
          <MathText raw value="E_J = \frac{\Phi_0 I_c}{2\pi}" />
          <MathText raw value="E_C = \frac{e^2}{2C}" />
          <MathText raw value="f_{01} \approx \sqrt{8E_JE_C} - E_C" />
          <MathText raw value="\alpha \approx -E_C" />
        </div>
      </div>
    </div>
  )
}
