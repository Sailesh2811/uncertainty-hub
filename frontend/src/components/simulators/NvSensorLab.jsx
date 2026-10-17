import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { fmtTesla, fmtTime, odmrDips, protonFieldTesla, sensitivityTesla, t1Us, t2DecoupledUs, t2StarUs, timeToDetect } from '../chapters/figures/nvMath.js'

// Design an NV magnetometer for a target. Pick the diamond, the optics and
// the room, read the sensitivity, and point it at something: a single proton
// at a chosen depth, a neuron's current, the Earth's field. The lab turns the
// chapter's four figures into one instrument with one question: can it see it,
// and how long does it take.

const TARGETS = [
  { key: 'proton', label: 'One proton, 5 nm away', field: () => protonFieldTesla(5), note: 'nanoscale NMR; needs a shallow defect' },
  { key: 'proton20', label: 'One proton, 20 nm away', field: () => protonFieldTesla(20), note: 'the same proton, 64 times fainter' },
  { key: 'neuron', label: 'A firing neuron, 10 µm away', field: () => 1e-9, note: 'about a nanotesla for a millisecond' },
  { key: 'heart', label: 'A heartbeat, on the chest', field: () => 5e-11, note: 'tens of picotesla; ensemble sensors do this' },
  { key: 'earth', label: "The Earth's field", field: () => 5e-5, note: 'compass territory' },
]

function Row({ label, value, set, min, max, step, fmt, spoken = fmt }) {
  return (
    <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, color: 'var(--text-primary)' }}><span>{label}</span><span className="font-mono" style={{ color: 'var(--text-secondary)' }}>{fmt(value)}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} aria-label={label} aria-valuetext={String(spoken(value))} style={{ width: '100%', accentColor: 'var(--accent)' }} />
    </label>
  )
}

const DEFAULTS = { logC13: Math.log10(1.1), logN: 4, temp: 300, logR: 5, contrast: 0.3, target: TARGETS[0], bias: 2 }

export default function NvSensorLab({ lesson }) {
  const [logC13, setLogC13] = useState(DEFAULTS.logC13)
  const [logN, setLogN] = useState(DEFAULTS.logN)
  const [temp, setTemp] = useState(DEFAULTS.temp)
  const [logR, setLogR] = useState(DEFAULTS.logR)
  const [contrast, setContrast] = useState(DEFAULTS.contrast)
  const [target, setTarget] = useState(DEFAULTS.target)
  const [bias, setBias] = useState(DEFAULTS.bias)
  const isDefault = logC13 === DEFAULTS.logC13 && logN === DEFAULTS.logN && temp === DEFAULTS.temp && logR === DEFAULTS.logR && contrast === DEFAULTS.contrast && target === DEFAULTS.target && bias === DEFAULTS.bias
  const reset = () => {
    setLogC13(DEFAULTS.logC13); setLogN(DEFAULTS.logN); setTemp(DEFAULTS.temp); setLogR(DEFAULTS.logR)
    setContrast(DEFAULTS.contrast); setTarget(DEFAULTS.target); setBias(DEFAULTS.bias)
  }

  const c13 = 10 ** logC13, n = 2 ** logN, R = 10 ** logR
  const t2s = t2StarUs(c13), t1 = t1Us(temp), t2 = t2DecoupledUs(t2s, n, t1)
  // A DC ODMR linewidth is set by T2*: Δν ≈ 1 / (π T2*). Decoupling helps AC sensing, not this line.
  const linewidthMHz = 1 / (Math.PI * t2s)
  const eta = sensitivityTesla(linewidthMHz, contrast, R)
  const B = target.field()
  const t = timeToDetect(eta, B)
  const [lo, hi] = odmrDips(bias)
  const verdict = t < 1 ? 'Seen in under a second.' : t < 60 ? 'Seen in under a minute.' : t < 3600 ? 'An hour of averaging: doable, if the target holds still.' : t < 86400 ? 'Most of a day. Purify the diamond or collect more light.' : 'Not with this sensor. Change the diamond, the optics, or the target.'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="section-heading">
        <p className="section-eyebrow">NV Magnetometer Lab</p>
        <h3 className="section-title">Build a sensor from one defect, then point it at something</h3>
        <p className="section-subtitle">The diamond sets the linewidth, the optics set the photons, the target sets the field. The answer is a time.</p>
      </div>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Change one thing and watch the averaging time; it moves by powers, not percent." />
      <div className="lab-grid">
        <div className="soft-panel p-4" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Try: pick One proton, 20 nm away, then lower the ¹³C fraction to 0.01 % and watch the averaging time fall from hours to a minute.
            </p>
            <button type="button" className="btn-secondary btn-sm" onClick={reset} disabled={isDefault}>Reset</button>
          </div>
          <p className="section-eyebrow" style={{ margin: 0 }}>The diamond</p>
          <Row label="¹³C fraction" value={logC13} set={setLogC13} min={-3} max={Math.log10(1.1)} step={0.05} fmt={(v) => `${10 ** v >= 1 ? (10 ** v).toFixed(1) : (10 ** v).toFixed(3)} %`} spoken={(v) => `carbon 13 ${10 ** v >= 1 ? (10 ** v).toFixed(1) : (10 ** v).toFixed(3)} percent`} />
          <Row label="Temperature" value={temp} set={setTemp} min={4} max={400} step={1} fmt={(v) => `${v} K`} spoken={(v) => `${v} kelvin`} />
          <Row label="Decoupling pulses (for AC sensing)" value={logN} set={setLogN} min={0} max={14} step={1} fmt={(v) => `${2 ** v}`} spoken={(v) => `${2 ** v} ${v === 0 ? 'pulse' : 'pulses'}`} />
          <p className="section-eyebrow" style={{ margin: '6px 0 0' }}>The optics</p>
          <Row label="Detected photon rate" value={logR} set={setLogR} min={3} max={8} step={0.1} fmt={(v) => `10^${v.toFixed(1)} /s`} spoken={(v) => `10 to the ${v.toFixed(1)} photons per second`} />
          <Row label="ODMR contrast" value={contrast} set={setContrast} min={0.05} max={0.4} step={0.01} fmt={(v) => `${(v * 100).toFixed(0)} %`} spoken={(v) => `${(v * 100).toFixed(0)} percent`} />
          <Row label="Bias field" value={bias} set={setBias} min={0} max={10} step={0.1} fmt={(v) => `${v.toFixed(1)} mT`} spoken={(v) => `${v.toFixed(1)} millitesla`} />
          <p className="section-eyebrow" style={{ margin: '6px 0 0' }}>The target</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {TARGETS.map((tg) => <button key={tg.key} type="button" aria-pressed={tg.key === target.key} onClick={() => setTarget(tg)} style={{ padding: '5px 10px', borderRadius: 9, cursor: 'pointer', fontSize: 11.5, fontWeight: 700, border: `1px solid ${tg.key === target.key ? 'var(--accent)' : 'var(--border)'}`, background: tg.key === target.key ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)', color: tg.key === target.key ? 'var(--accent-strong)' : 'var(--text-secondary)' }}>{tg.label}</button>)}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SettledReadout text={`${target.label}: averaging time ${fmtTime(t * 1e6)}. ${verdict}`} />
          {[
            ['Coherence T2* · T2 · T1', `${fmtTime(t2s)} · ${fmtTime(t2)} · ${fmtTime(t1)}`, 'bath, decoupling, phonons'],
            ['ODMR dips', `${lo.toFixed(3)} and ${hi.toFixed(3)} GHz`, `${(2 * 28.02 * bias).toFixed(0)} MHz apart at ${bias.toFixed(1)} mT`],
            ['Linewidth Δν = 1 / π T2*', `${linewidthMHz >= 1 ? linewidthMHz.toFixed(2) + ' MHz' : (linewidthMHz * 1000).toFixed(0) + ' kHz'}`, 'a purer diamond gives a sharper dip'],
            ['Sensitivity η', `${fmtTesla(eta)}/√Hz`, 'Δν / (γ C √R)'],
            ['Target field', fmtTesla(B), target.note],
            ['Averaging time, 3σ', fmtTime(t * 1e6), verdict],
          ].map(([k, v, note]) => (
            <div key={k} className="value-card"><span className="value-label">{k}</span><p className="font-mono" style={{ margin: 0, fontSize: 14, fontWeight: 800, color: 'var(--text-primary)' }}>{v}</p><p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>{note}</p></div>
          ))}
        </div>
      </div>
    </div>
  )
}
