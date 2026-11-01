import { useState } from 'react'
import { diodeCurrent, rectifier, rectifierTrace } from '../../../lib/lab/electronics.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle, lin } from './snScales.js'

/**
 * Fig. - two views of a silicon diode.
 *
 * I-V: the Shockley curve with Is = 10⁻¹⁴ A at 300 K, near zero until about
 * 0.6 V and then steep. Rectifier: a 10 V, 50 Hz sine through the diode into
 * 1 kΩ and a reservoir capacitor; the output holds near 9.3 V and sags by the
 * ripple between peaks, smaller for a larger C.
 */

const W = 300
const H = 140
const VIEWS = [{ value: 'iv', label: 'I-V curve' }, { value: 'rect', label: 'Rectifier' }]
const CAPS = [{ value: 100e-6, label: '100 µF' }, { value: 1000e-6, label: '1000 µF' }]

function IV() {
  const sx = lin(-0.2, 0.8, 30, W - 10)
  const sy = lin(-1, 10, H - 22, 10)
  let d = ''
  for (let i = 0; i <= 200; i += 1) {
    const v = -0.2 + (i / 200) * 1.0
    const ma = Math.min(10.5, diodeCurrent(v) * 1e3)
    d += `${i ? 'L' : 'M'}${sx(v).toFixed(1)} ${sy(ma).toFixed(1)}`
  }
  return (
    <>
      <line x1={30} y1={sy(0)} x2={W - 10} y2={sy(0)} stroke="var(--border-strong)" />
      <line x1={sx(0)} y1={sy(-1)} x2={sx(0)} y2={sy(10)} stroke="var(--border-strong)" />
      {[0, 0.2, 0.4, 0.6, 0.8].map((v) => <text key={v} x={sx(v)} y={H - 10} fontSize="7.5" textAnchor="middle" fill="var(--text-muted)">{v}</text>)}
      {[5, 10].map((m) => <text key={m} x={sx(0) - 4} y={sy(m) + 3} fontSize="7.5" textAnchor="end" fill="var(--text-muted)">{m}</text>)}
      <text x={W - 10} y={H - 1} fontSize="8" textAnchor="end" fill="var(--text-secondary)">V, volts</text>
      <text x={sx(0) + 4} y={16} fontSize="8" fill="var(--text-secondary)">I, mA</text>
      <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
      <line x1={sx(0.655)} y1={sy(0)} x2={sx(0.655)} y2={sy(1)} stroke="var(--signal)" strokeDasharray="2 2" />
      <circle cx={sx(0.655)} cy={sy(1)} r="2.6" fill="var(--signal)" />
      <text x={sx(0.655) - 4} y={sy(1) - 5} fontSize="7.5" textAnchor="end" fill="var(--signal)">1 mA at 0.655 V</text>
    </>
  )
}

function Rect({ c }) {
  const trace = rectifierTrace({ vPeak: 10, freq: 50, rLoad: 1e3, c }, 3)
  const sx = lin(0, 0.06, 30, W - 10)
  const sy = lin(-10.5, 10.5, H - 22, 10)
  const din = trace.map((p, i) => `${i ? 'L' : 'M'}${sx(p.t).toFixed(1)} ${sy(p.vin).toFixed(1)}`).join('')
  const dout = trace.map((p, i) => `${i ? 'L' : 'M'}${sx(p.t).toFixed(1)} ${sy(p.vout).toFixed(1)}`).join('')
  return (
    <>
      <line x1={30} y1={sy(0)} x2={W - 10} y2={sy(0)} stroke="var(--border-strong)" />
      <line x1={30} y1={sy(-10.5)} x2={30} y2={sy(10.5)} stroke="var(--border-strong)" />
      {[-10, 0, 10].map((v) => <text key={v} x={26} y={sy(v) + 3} fontSize="7.5" textAnchor="end" fill="var(--text-muted)">{v < 0 ? `−${-v}` : v}</text>)}
      {[0, 20, 40, 60].map((t) => <text key={t} x={sx(t / 1000)} y={H - 10} fontSize="7.5" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
      <text x={W - 10} y={H - 1} fontSize="8" textAnchor="end" fill="var(--text-secondary)">time, ms</text>
      <path d={din} fill="none" stroke="var(--text-muted)" strokeDasharray="3 2" />
      <path d={dout} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
      <text x={34} y={16} fontSize="8" fill="var(--text-secondary)">dashed: input; solid: output on C</text>
    </>
  )
}

export default function ElDiode() {
  const [view, setView] = useState('iv')
  const [c, setC] = useState(1000e-6)
  const r = rectifier({ vPeak: 10, freq: 50, rLoad: 1e3, c })

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="View" options={VIEWS} value={view} onChange={setView} />
        {view === 'rect' && <Chips label="Capacitor" options={CAPS} value={c} onChange={setC} />}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={view === 'iv'
          ? 'Diode current against voltage: almost none below 0.5 volts, then rising steeply, 1 milliamp at 0.655 volts.'
          : `Half-wave rectifier output: about 9.3 volts with ${r.ripple.toFixed(2)} volts of ripple.`}>
        {view === 'iv' ? <IV /> : <Rect c={c} />}
      </svg>

      {view === 'rect' && (
        <p className="fig-dm-readout">
          <span>Output <b>9.3 V</b></span>
          <span>Ripple estimate <b>{r.ripple.toFixed(r.ripple < 1 ? 3 : 2)} V</b></span>
        </p>
      )}
      <SettledReadout text={view === 'iv' ? 'Diode I-V curve.' : `Rectifier with ${c * 1e6} microfarads: ripple ${r.ripple.toFixed(3)} volts.`} />
    </div>
  )
}
