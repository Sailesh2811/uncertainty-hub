import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { STAGES, addedNoisePhotons, excitedPopulation, fmtW, heatBudget, leakage, photonsAtQubit, piPulseNs, readoutError, readoutSnr, temperatureFromPhotons } from '../chapters/figures/cryoMath.js'

// Design the whole machine around the chip: how many qubits, how many wires,
// how much attenuation, which amplifier, how fast a gate, how long a readout.
// Four verdicts come back: does it stay cold, is the qubit in its ground
// state, does the gate leak, can you read it. Every chapter figure is one of
// these knobs; the lab is all of them pulling on each other.

function Row({ label, value, set, min, max, step, fmt, spoken = fmt }) {
  return (
    <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, color: 'var(--text-primary)' }}><span>{label}</span><span className="font-mono" style={{ color: 'var(--text-secondary)' }}>{fmt(value)}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} aria-label={label} aria-valuetext={String(spoken(value))} style={{ width: '100%', accentColor: 'var(--accent)' }} />
    </label>
  )
}

const ok = (good) => (good ? 'var(--accent-strong)' : 'var(--danger)')

const DEFAULTS = { qubits: 127, lines: 1, atten: 60, paramp: true, rabi: 25, drag: true, tau: 1 }

export default function CryoSystemLab({ lesson }) {
  const [qubits, setQubits] = useState(DEFAULTS.qubits)
  const [lines, setLines] = useState(DEFAULTS.lines)
  const [atten, setAtten] = useState(DEFAULTS.atten)
  const [paramp, setParamp] = useState(DEFAULTS.paramp)
  const [rabi, setRabi] = useState(DEFAULTS.rabi)
  const [drag, setDrag] = useState(DEFAULTS.drag)
  const [tau, setTau] = useState(DEFAULTS.tau)
  const isDefault = qubits === DEFAULTS.qubits && lines === DEFAULTS.lines && atten === DEFAULTS.atten && paramp === DEFAULTS.paramp && rabi === DEFAULTS.rabi && drag === DEFAULTS.drag && tau === DEFAULTS.tau
  const reset = () => {
    setQubits(DEFAULTS.qubits); setLines(DEFAULTS.lines); setAtten(DEFAULTS.atten); setParamp(DEFAULTS.paramp)
    setRabi(DEFAULTS.rabi); setDrag(DEFAULTS.drag); setTau(DEFAULTS.tau)
  }
  const f = 5

  const budget = heatBudget(qubits, lines)
  const tightest = STAGES.reduce((w, s) => (budget.load[s.key] / s.power > budget.load[w.key] / w.power ? s : w), STAGES[0])
  const tightFrac = budget.load[tightest.key] / tightest.power
  // Split the attenuation equally over the three cold stages, the usual practice.
  const per = atten / 3
  const nQ = photonsAtQubit(f, { '4K': per, still: 0, cp: per, mxc: per })
  const tEff = temperatureFromPhotons(f, nQ)
  const excited = excitedPopulation(f, tEff)
  const leak = leakage(rabi, -250, drag)
  const nAdd = paramp ? 0.5 + addedNoisePhotons(2, 7) / 100 : addedNoisePhotons(2, 7)
  const err = readoutError(readoutSnr(5, 1, tau, 0.3, nAdd))
  const gateNs = piPulseNs(rabi)

  const cards = [
    ['Stays cold?', tightFrac < 1 ? 'Yes' : 'No', `${budget.lines} lines · ${tightest.label.toLowerCase()} at ${(tightFrac * 100).toFixed(0)} % of ${fmtW(tightest.power)}`, tightFrac < 1],
    ['Qubit starts in |0⟩?', excited < 0.01 ? 'Yes' : excited < 0.05 ? 'Marginal' : 'No', `${nQ.toExponential(1)} thermal photons on the line, effective ${(tEff * 1000).toFixed(0)} mK, ${(excited * 100).toFixed(excited > 0.01 ? 1 : 3)} % excited`, excited < 0.01],
    ['Gate stays in the qubit?', leak < 1e-3 ? 'Yes' : 'No', `${gateNs.toFixed(0)} ns π pulse · leakage ${leak >= 0.01 ? (leak * 100).toFixed(1) + ' %' : leak.toExponential(1)}`, leak < 1e-3],
    ['Readable in one shot?', err < 0.02 ? 'Yes' : 'No', `${(err * 100).toFixed(err < 0.01 ? 2 : 1)} % error in ${tau.toFixed(1)} µs ${paramp ? 'with' : 'without'} a parametric amplifier`, err < 0.02],
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="section-heading">
        <p className="section-eyebrow">Cryogenic System Lab</p>
        <h3 className="section-title">Design the machine around the chip</h3>
        <p className="section-subtitle">Qubits, wires, attenuation, amplifier, pulse, readout. Four verdicts, all pulling on each other.</p>
      </div>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Push one knob until a verdict turns red, then find the other knob that turns it back." />
      <div className="lab-grid">
        <div className="soft-panel p-4" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Try: raise Qubits to 1000 and watch Stays cold turn to No, or lower the attenuation to 40 dB and watch the qubit warm up.
            </p>
            <button type="button" className="btn-secondary btn-sm" onClick={reset} disabled={isDefault}>Reset</button>
          </div>
          <p className="section-eyebrow" style={{ margin: 0 }}>The machine</p>
          <Row label="Qubits" value={qubits} set={setQubits} min={5} max={2000} step={1} fmt={(v) => `${v}`} />
          <Row label="Control lines per qubit" value={lines} set={setLines} min={1} max={3} step={1} fmt={(v) => `${v}`} />
          <Row label="Attenuation on each drive line" value={atten} set={setAtten} min={0} max={80} step={10} fmt={(v) => `${v} dB`} spoken={(v) => `${v} decibels`} />
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, color: 'var(--text-secondary)' }}><input type="checkbox" checked={paramp} onChange={(e) => setParamp(e.target.checked)} /> Parametric amplifier on each readout line</label>
          <p className="section-eyebrow" style={{ margin: '6px 0 0' }}>The pulses</p>
          <Row label="Drive strength → Rabi frequency" value={rabi} set={setRabi} min={2} max={60} step={1} fmt={(v) => `${v} MHz`} spoken={(v) => `${v} megahertz`} />
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12, color: 'var(--text-secondary)' }}><input type="checkbox" checked={drag} onChange={(e) => setDrag(e.target.checked)} /> DRAG pulse shaping</label>
          <Row label="Readout integration" value={tau} set={setTau} min={0.2} max={5} step={0.1} fmt={(v) => `${v.toFixed(1)} µs`} spoken={(v) => `${v.toFixed(1)} microseconds`} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SettledReadout text={cards.map(([k, v]) => `${k} ${v}.`).join(' ')} />
          {cards.map(([k, v, note, good]) => (
            <div key={k} className="value-card" style={{ borderColor: ok(good) }}>
              <span className="value-label">{k}</span>
              <p className="font-mono" style={{ margin: 0, fontSize: 16, fontWeight: 800, color: ok(good) }}>{v}</p>
              <p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>{note}</p>
            </div>
          ))}
          <div className="value-card">
            <span className="value-label">Heat on each plate</span>
            {STAGES.map((s) => <p key={s.key} className="font-mono" style={{ margin: '2px 0 0', fontSize: 11.5, color: budget.load[s.key] > s.power ? 'var(--danger)' : 'var(--text-secondary)' }}>{s.label}: {fmtW(budget.load[s.key])} of {fmtW(s.power)}</p>)}
          </div>
        </div>
      </div>
    </div>
  )
}
