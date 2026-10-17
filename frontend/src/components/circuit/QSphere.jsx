import { useRef, useState } from 'react'
import MathText from '../MathText.jsx'
import RichMathText from '../RichMathText.jsx'

// Q-sphere: every populated basis state is a point placed by Hamming weight
// (|00..0> at the top pole, |11..1> at the bottom). Dot size ∝ probability,
// dot color ∝ amplitude phase. Lines run from the center to each point.

const SIZE = 300
const C = SIZE / 2
const R = 110
const SPEED = 0.01
const PITCH_LIMIT = Math.PI / 2 - 0.12
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

function rotate({ x, y, z }, yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw)
  const cp = Math.cos(pitch), sp = Math.sin(pitch)
  const rx = x * cy + z * sy
  const rz = -x * sy + z * cy
  const ry = y * cp - rz * sp
  const depth = y * sp + rz * cp
  return { x: rx, y: ry, depth }
}
const project = p => ({ x: C + p.x * R, y: C - p.y * R, depth: p.depth })

function hammingWeight(label) {
  let w = 0
  for (const ch of label) if (ch === '1') w += 1
  return w
}

function phaseColor(re, im) {
  const phase = Math.atan2(im, re) // -π..π
  const hue = ((phase + Math.PI) / (2 * Math.PI)) * 360
  return `hsl(${hue.toFixed(0)}, 85%, 62%)`
}

export default function QSphere({ amplitudes = {}, numQubits = 1 }) {
  const [view, setView] = useState({ yaw: Math.PI / 5, pitch: -Math.PI / 8 })
  const [hover, setHover] = useState(null)
  const drag = useRef(null)

  // Group populated states by Hamming weight, assign even longitudes.
  const populated = Object.entries(amplitudes).filter(([, a]) => {
    const p = a.real * a.real + a.imag * a.imag
    return p > 1e-4
  })

  // A wide register in equal superposition populates every basis state, and
  // thousands of SVG points is both unreadable and slow. Keep the heaviest —
  // they are the ones carrying the state — and say what was left out.
  const MAX_POINTS = 512
  const truncated = populated.length > MAX_POINTS
  const entries = truncated
    ? [...populated]
      .sort((a, b) => {
        const pa = a[1].real * a[1].real + a[1].imag * a[1].imag
        const pb = b[1].real * b[1].real + b[1].imag * b[1].imag
        return pb - pa
      })
      .slice(0, MAX_POINTS)
    : populated

  const byWeight = {}
  for (const [label, amp] of entries) {
    const w = hammingWeight(label)
    ;(byWeight[w] ||= []).push({ label, amp })
  }

  const points = []
  for (const [wStr, group] of Object.entries(byWeight)) {
    const w = Number(wStr)
    const theta = numQubits === 0 ? 0 : (Math.PI * w) / numQubits
    group.sort((a, b) => a.label.localeCompare(b.label))
    group.forEach(({ label, amp }, k) => {
      const phi = (2 * Math.PI * k) / group.length + (w * 0.4)
      const sinT = Math.sin(theta)
      const v = { x: sinT * Math.cos(phi), y: Math.cos(theta), z: sinT * Math.sin(phi) }
      const prob = amp.real * amp.real + amp.imag * amp.imag
      const phaseDeg = (Math.atan2(amp.imag, amp.real) * 180) / Math.PI
      points.push({ label, prob, amp, phaseDeg, color: phaseColor(amp.real, amp.imag), v })
    })
  }

  const projected = points
    .map(p => ({ ...p, p: project(rotate(p.v, view.yaw, view.pitch)) }))
    .sort((a, b) => a.p.depth - b.p.depth) // back-to-front

  const origin = project(rotate({ x: 0, y: 0, z: 0 }, view.yaw, view.pitch))

  // Latitude rings for each weight level
  const rings = []
  for (let w = 0; w <= numQubits; w++) {
    const theta = numQubits === 0 ? 0 : (Math.PI * w) / numQubits
    const pts = []
    for (let s = 0; s <= 48; s++) {
      const phi = (s / 48) * 2 * Math.PI
      const sinT = Math.sin(theta)
      pts.push(project(rotate({ x: sinT * Math.cos(phi), y: Math.cos(theta), z: sinT * Math.sin(phi) }, view.yaw, view.pitch)))
    }
    rings.push(pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' '))
  }

  function onDown(e) {
    e.preventDefault()
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, ...view }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function onMove(e) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    setView({
      yaw: d.yaw + (e.clientX - d.x) * SPEED,
      pitch: clamp(d.pitch + (e.clientY - d.y) * SPEED, -PITCH_LIMIT, PITCH_LIMIT),
    })
  }
  function onUp(e) {
    if (drag.current?.id === e.pointerId) drag.current = null
  }

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[300px]">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="w-full touch-none select-none"
        style={{ cursor: 'grab' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <circle cx={C} cy={C} r={R} fill="var(--bloch-highlight)" stroke="var(--bloch-ring)" strokeWidth="1.2" />
        {rings.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="var(--diagram-wire)" strokeOpacity="0.5" strokeWidth="0.8" />
        ))}
        {/* connecting lines */}
        {projected.map(pt => (
          <line key={`l-${pt.label}`} x1={origin.x} y1={origin.y} x2={pt.p.x} y2={pt.p.y}
            stroke={pt.color} strokeWidth="1" opacity={pt.p.depth >= 0 ? 0.55 : 0.25} />
        ))}
        {/* dots */}
        {projected.map(pt => (
          <g
            key={`d-${pt.label}`}
            opacity={pt.p.depth >= 0 ? 1 : 0.55}
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => setHover(pt)}
            onMouseLeave={() => setHover(h => (h?.label === pt.label ? null : h))}
          >
            <circle
              cx={pt.p.x} cy={pt.p.y} r={5 + Math.sqrt(pt.prob) * 16}
              fill={pt.color} stroke={hover?.label === pt.label ? 'var(--text-primary)' : 'var(--bg-card)'}
              strokeWidth={hover?.label === pt.label ? 2 : 1.2}
            />
          </g>
        ))}
        <circle cx={origin.x} cy={origin.y} r="3" fill="var(--text-primary)" opacity="0.7" />
      </svg>

      {/* Rich hover tooltip */}
      {hover && (
        <div
          className="absolute z-20 pointer-events-none -translate-x-1/2 -translate-y-full -mt-2 rounded-[4px] border border-[var(--cs-hair-strong,var(--border))] bg-[var(--surface-overlay)] shadow-xl px-3 py-2 whitespace-nowrap"
          style={{ left: `${(hover.p.x / SIZE) * 100}%`, top: `${(hover.p.y / SIZE) * 100}%` }}
        >
          <div className="font-mono text-sm font-bold text-text-primary mb-1"><MathText value={`|${hover.label}⟩`} /></div>
          <dl className="grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5 text-[11px] font-mono">
            <dt className="text-text-muted">Probability</dt>
            <dd className="text-text-secondary text-right">{(hover.prob * 100).toFixed(1)}%</dd>
            <dt className="text-text-muted">Amplitude</dt>
            <dd className="text-text-secondary text-right">{Math.sqrt(hover.prob).toFixed(3)}</dd>
            <dt className="text-text-muted">Phase</dt>
            <dd className="text-text-secondary text-right">{hover.phaseDeg.toFixed(0)}°</dd>
          </dl>
        </div>
      )}
      </div>
      <RichMathText as="p" className="cs-caption text-center max-w-[320px]">
        Dot <span className="text-text-secondary font-semibold">size</span> = probability,
        {' '}<span className="text-text-secondary font-semibold">color</span> = phase. Top pole |0…0⟩, bottom |1…1⟩. Drag to rotate.
      </RichMathText>
      {truncated && (
        <p className="cs-caption text-center max-w-[320px]">
          Showing the {MAX_POINTS} heaviest of {populated.length.toLocaleString()} populated
          states, the rest carry too little probability to place.
        </p>
      )}
    </div>
  )
}
