import { useState } from 'react'
import { fmtTime, t1Us, t2DecoupledUs, t2StarUs } from './nvMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — Where diamond coherence comes from, and where it is spent.
 *
 * Three numbers, three knobs. T2* is set by the ¹³C nuclear spins around
 * the defect: purify the carbon and it grows. T2 is what decoupling pulses
 * recover from that bath, growing with the pulse count until T1 stops it.
 * T1 is phonons: room temperature gives milliseconds, and cooling below 20 K
 * gives hours. The point is that the same defect spans microseconds to hours
 * depending on the crystal it is in and the room it is in.
 */
export default function SpinBath() {
  const [c13, setC13] = useState(1.1)
  const [logN, setLogN] = useState(0)  // pulses = 2^logN
  const [temp, setTemp] = useState(300)
  const n = 2 ** logN
  const t2s = t2StarUs(c13)
  const t1 = t1Us(temp)
  const t2 = t2DecoupledUs(t2s, n, t1)
  const bar = (us) => `${Math.min(100, Math.max(0, ((Math.log10(us) + 0.5) / (Math.log10(3.6e9) + 0.5)) * 100))}%`
  const rows = [
    ['T2*  free dephasing', t2s, 'set by the ¹³C bath'],
    [`T2  with ${n} decoupling pulse${n === 1 ? '' : 's'}`, t2, t2 >= t1 * 0.99 ? 'now limited by T1' : 'bath noise echoed away'],
    ['T1  spin relaxation', t1, 'set by phonons, so by temperature'],
  ]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {rows.map(([k, v, note]) => (
          <div key={k}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 2 }}>
              <span className="font-mono" style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>{k} <span style={{ fontWeight: 500, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>· {note}</span></span>
              <span className="font-mono" style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{fmtTime(v)}</span>
            </div>
            <div style={{ height: 10, borderRadius: 999, background: 'var(--surface-muted)' }}><div style={{ height: '100%', width: bar(v), borderRadius: 999, background: 'var(--accent)', opacity: 0.75, transition: 'width .25s' }} /></div>
          </div>
        ))}
        <div className="font-mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: 'var(--text-muted)' }}><span>1 µs</span><span>1 ms</span><span>1 s</span><span>1 h</span></div>
      </div>
      <div className="lab-grid" data-min="narrow">
        <label style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>¹³C in the crystal</span><span className="font-mono">{c13 >= 1 ? c13.toFixed(1) : c13.toFixed(3)} %</span></span>
          <input type="range" min={-3} max={Math.log10(1.1)} step={0.05} value={Math.log10(c13)} onChange={(e) => setC13(10 ** Number(e.target.value))} aria-label="Carbon 13 fraction" aria-valuetext={`${c13 >= 1 ? c13.toFixed(1) : c13.toFixed(3)} percent carbon 13`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </label>
        <label style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Decoupling pulses</span><span className="font-mono">{n}</span></span>
          <input type="range" min={0} max={14} step={1} value={logN} onChange={(e) => setLogN(Number(e.target.value))} aria-label="Number of decoupling pulses" aria-valuetext={`${n} ${n === 1 ? 'pulse' : 'pulses'}`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </label>
        <label style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Temperature</span><span className="font-mono">{temp} K</span></span>
          <input type="range" min={4} max={400} step={1} value={temp} onChange={(e) => setTemp(Number(e.target.value))} aria-label="Temperature" aria-valuetext={`${temp} kelvin`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </label>
      </div>
      <SettledReadout text={`T2 star ${fmtTime(t2s)}, T2 ${fmtTime(t2)}, T1 ${fmtTime(t1)}.`} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Natural carbon is 1.1 % ¹³C, each one a small magnet jittering the defect: T2* of a couple of microseconds. Grow the diamond from ¹²C and it grows a hundredfold. Echo pulses recover more, and at room temperature the wall is T1 at a few milliseconds. Cool to liquid helium and T1 is hours, which is how a second of coherence was measured in 2018. Models fit to published devices, good to a factor of two.
      </p>
    </div>
  )
}
