import { useCallback, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { CxAxes, CxArrow } from '../chapters/figures/CxPlaneKit.jsx'
import { useCxDrag, planeScale, svgStyle, SIZE } from '../chapters/figures/cxPlaneUtils.js'
import {
  fromPolar, add, mul, conj, abs, abs2, argDeg, expi, powersOf, interference, fmt, fmtC, fmtDeg,
} from '../../lib/toolkit/complexNumbers.js'

/*
 * The complex numbers lab.
 *
 * Two complex numbers z₁ and z₂, each set by length r and angle θ with
 * sliders or by dragging on the plane. The lab shows the sum (drawn tip to
 * tail), the product, the conjugate of z₁, both squared lengths and the
 * interference |z₁ + z₂|². Turn mode multiplies z₁ by e^{iφ} again and again
 * and draws the trail, so the reader sees a length that never changes and an
 * angle that grows by φ each press.
 *
 * Every number comes from lib/toolkit/complexNumbers.js.
 */

const Fact = ({ label, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }

function pill(on) {
  return {
    padding: '6px 12px',
    minHeight: 36,
    borderRadius: 4,
    border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
    background: on ? 'var(--accent)' : 'var(--surface-soft)',
    color: on ? 'var(--on-accent)' : 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
    fontSize: 13,
    cursor: 'pointer',
  }
}

function Dial({ label, value, min, max, step, onChange, aria, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 110 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value}${unit === '°' ? ' degrees' : ''}`} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 48, textAlign: 'right' }}>{step < 1 ? value.toFixed(1) : fmt(value, 0)}{unit}</span>
    </label>
  )
}

const roundTo = (v, step) => Math.round(v / step) * step

export default function ComplexLab({ lesson }) {
  const [n1, setN1] = useState({ r: 1, t: 0 })
  const [n2, setN2] = useState({ r: 1, t: 120 })
  const [mode, setMode] = useState('pair')
  const [dragging, setDragging] = useState('z1')
  const [phi, setPhi] = useState(45)
  const [presses, setPresses] = useState(0)

  const z1 = fromPolar(n1.r, n1.t)
  const z2 = fromPolar(n2.r, n2.t)
  const sum = add(z1, z2)
  const prod = mul(z1, z2)
  const trail = powersOf(z1, expi(phi), presses)
  const w = trail[trail.length - 1]

  const shown = mode === 'pair' ? [z1, z2, sum, prod] : trail
  const R = Math.max(3, Math.ceil(Math.max(...shown.map(abs)) + 0.3))
  const { x, y } = planeScale(R)

  const onPoint = useCallback((p) => {
    const r = Math.min(3, roundTo(Math.hypot(p.re, p.im), 0.1))
    const t = roundTo(Math.atan2(p.im, p.re) * (180 / Math.PI), 5)
    const next = { r: Number(r.toFixed(1)), t: t === -180 ? 180 : t }
    if (dragging === 'z1') setN1(next)
    else setN2(next)
    setPresses(0)
  }, [dragging])
  const { ref, handlers } = useCxDrag(R, onPoint)

  const setOne = (which, key) => (v) => {
    setPresses(0)
    if (which === 'z1') setN1((prev) => ({ ...prev, [key]: v }))
    else setN2((prev) => ({ ...prev, [key]: v }))
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the number before you move a slider, then read it." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div role="group" aria-label="Lab mode" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>Mode</span>
          <button type="button" aria-pressed={mode === 'pair'} onClick={() => setMode('pair')} style={pill(mode === 'pair')}>Two numbers</button>
          <button type="button" aria-pressed={mode === 'turn'} onClick={() => setMode('turn')} style={pill(mode === 'turn')}>Turn mode</button>
        </div>
        <Dial label="Length of z₁" value={n1.r} min={0} max={3} step={0.1} onChange={setOne('z1', 'r')} aria="Length of z1" />
        <Dial label="Angle of z₁" value={n1.t} min={-180} max={180} step={5} unit="°" onChange={setOne('z1', 't')} aria="Angle of z1" />
        {mode === 'pair' ? (
          <>
            <Dial label="Length of z₂" value={n2.r} min={0} max={3} step={0.1} onChange={setOne('z2', 'r')} aria="Length of z2" />
            <Dial label="Angle of z₂" value={n2.t} min={-180} max={180} step={5} unit="°" onChange={setOne('z2', 't')} aria="Angle of z2" />
            <div role="group" aria-label="Dragging moves" style={row}>
              <span className="section-eyebrow" style={{ minWidth: 80 }}>Drag moves</span>
              {['z1', 'z2'].map((k) => (
                <button key={k} type="button" aria-pressed={dragging === k} onClick={() => setDragging(k)} style={pill(dragging === k)}>
                  {k === 'z1' ? 'z₁' : 'z₂'}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <Dial label="Turn angle φ" value={phi} min={-180} max={180} step={5} unit="°" onChange={(v) => { setPhi(v); setPresses(0) }} aria="Turn angle phi" />
            <div style={row}>
              <button type="button" className="btn-secondary btn-sm" aria-label="Multiply by e to the i phi" onClick={() => setPresses((p) => Math.min(p + 1, 72))}>
                Multiply by e<sup>iφ</sup>
              </button>
              <button type="button" className="btn-secondary btn-sm" onClick={() => setPresses(0)}>Reset turns</button>
            </div>
          </>
        )}
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', alignItems: 'start' }}>
        <svg ref={ref} viewBox={`0 0 ${SIZE} ${SIZE}`} style={svgStyle('22rem', mode === 'pair')} role="img" {...(mode === 'pair' ? handlers : {})}
          aria-label={mode === 'pair'
            ? `z1 is ${fmtC(z1)}, z2 is ${fmtC(z2)}, their sum ${fmtC(sum)} and product ${fmtC(prod)}.`
            : `After ${presses} turns by ${phi} degrees, z1 has moved to ${fmtC(w)}.`}>
          <CxAxes R={R} ticks={R <= 4} />
          {mode === 'pair' ? (
            <>
              <CxArrow R={R} to={prod} color="var(--text-muted)" width={1.2} dashed label="z₁z₂" />
              <CxArrow R={R} to={z1} label="z₁" dot={dragging === 'z1'} />
              <CxArrow R={R} from={z1} to={sum} color="var(--text-secondary)" width={1.5} />
              <CxArrow R={R} to={z2} color="var(--text-secondary)" label="z₂" dot={dragging === 'z2'} />
              <CxArrow R={R} to={sum} color="var(--text-primary)" width={1.6} dashed label="z₁ + z₂" />
            </>
          ) : (
            <>
              <circle cx={x(0)} cy={y(0)} r={abs(z1) * planeScale(R).u} fill="none" stroke="var(--border-strong)" strokeDasharray="3 3" />
              {trail.slice(0, -1).map((p, i) => (
                <circle key={i} cx={x(p.re)} cy={y(p.im)} r="3.5" fill="var(--text-muted)" />
              ))}
              <CxArrow R={R} to={w} dot label="w" />
            </>
          )}
        </svg>

        {mode === 'pair' ? (
          <dl style={facts}>
            <Fact label="z₁">{fmtC(z1)}</Fact>
            <Fact label="z₂">{fmtC(z2)}</Fact>
            <Fact label="z₁ + z₂">{fmtC(sum)}</Fact>
            <Fact label="z₁ z₂">{fmtC(prod)}</Fact>
            <Fact label="|z₁ z₂|">{fmt(abs(prod))}</Fact>
            <Fact label="Angle of z₁ z₂">{abs(prod) > 1e-9 ? fmtDeg(argDeg(prod)) : 'undefined'}</Fact>
            <Fact label="z̄₁">{fmtC(conj(z1))}</Fact>
            <Fact label="|z₁|²">{fmt(abs2(z1))}</Fact>
            <Fact label="|z₂|²">{fmt(abs2(z2))}</Fact>
            <Fact label="|z₁ + z₂|²">{fmt(interference(z1, z2))}</Fact>
          </dl>
        ) : (
          <dl style={facts}>
            <Fact label="Presses">{presses}</Fact>
            <Fact label={<>w = z₁ × (e<sup>iφ</sup>)<sup>n</sup></>}>{fmtC(w)}</Fact>
            <Fact label="|w|">{fmt(abs(w))}</Fact>
            <Fact label="Angle of w">{abs(w) > 1e-9 ? fmtDeg(argDeg(w)) : 'undefined'}</Fact>
          </dl>
        )}
        <SettledReadout text={mode === 'pair'
          ? `Sum ${fmtC(sum)}, product ${fmtC(prod)}, squared length of the sum ${fmt(interference(z1, z2))}.`
          : `After ${presses} presses, w is ${fmtC(w)}, length ${fmt(abs(w))}.`} />
      </div>
    </div>
  )
}
