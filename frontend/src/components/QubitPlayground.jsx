import { useCallback, useMemo, useState } from 'react'

// A "play with a qubit" toy for the About page. Unlike the lesson Bloch sphere
// (which rotates the camera around a fixed state), here dragging changes the
// STATE itself:  |ψ⟩ = cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩.
// Vertical drag → polar angle θ, horizontal drag → azimuth φ. Everything shown
// (amplitudes, probabilities) is computed live.

const R = 92
const CX = 130
const CY = 130
const ELEV = (72 * Math.PI) / 180 // view tilt: look slightly from above
const SIN_E = Math.sin(ELEV)
const COS_E = Math.cos(ELEV)

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)) }

// project a unit-sphere point (z up) to screen space
function project(x, y, z) {
  const zp = y * SIN_E + z * COS_E // vertical axis after tilt
  const yp = y * COS_E - z * SIN_E // depth after tilt
  return { x: CX + R * x, y: CY - R * zp, depth: yp }
}

const PRESETS = [
  { label: '|0⟩', theta: 0.0001, phi: 0 },
  { label: '|1⟩', theta: Math.PI - 0.0001, phi: 0 },
  { label: '|+⟩', theta: Math.PI / 2, phi: 0 },
  { label: '|−⟩', theta: Math.PI / 2, phi: Math.PI },
  { label: '|i⟩', theta: Math.PI / 2, phi: Math.PI / 2 },
]

export default function QubitPlayground() {
  const [theta, setTheta] = useState(1.0)
  const [phi, setPhi] = useState(0.7)

  const onPointerDown = useCallback((e) => {
    e.preventDefault()
    const start = { sx: e.clientX, sy: e.clientY, st: theta, sp: phi }
    const onMove = (ev) => {
      setTheta(clamp(start.st + (ev.clientY - start.sy) * 0.012, 0.0001, Math.PI - 0.0001))
      setPhi(start.sp + (ev.clientX - start.sx) * 0.012)
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }, [theta, phi])

  const geom = useMemo(() => {
    const x = Math.sin(theta) * Math.cos(phi)
    const y = Math.sin(theta) * Math.sin(phi)
    const z = Math.cos(theta)
    return { tip: project(x, y, z), a: Math.cos(theta / 2), b: Math.sin(theta / 2) }
  }, [theta, phi])

  const equator = []
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2
    const p = project(Math.cos(a), Math.sin(a), 0)
    equator.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`)
  }
  const meridian = []
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * Math.PI * 2
    const p = project(Math.sin(t) * Math.cos(phi), Math.sin(t) * Math.sin(phi), Math.cos(t))
    meridian.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`)
  }

  const north = project(0, 0, 1)
  const south = project(0, 0, -1)
  const tipFront = geom.tip.depth >= 0
  const phiDeg = (((phi % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) * (180 / Math.PI)

  return (
    <div className="bloch">
      <div
        className="bloch-stage"
        onPointerDown={onPointerDown}
        role="img"
        aria-label="Interactive qubit — drag to rotate the state on the Bloch sphere"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') setTheta((t) => clamp(t - 0.12, 0.0001, Math.PI - 0.0001))
          if (e.key === 'ArrowDown') setTheta((t) => clamp(t + 0.12, 0.0001, Math.PI - 0.0001))
          if (e.key === 'ArrowLeft') setPhi((p) => p - 0.15)
          if (e.key === 'ArrowRight') setPhi((p) => p + 0.15)
        }}
      >
        <svg viewBox="0 0 260 260" className="bloch-svg">
          <defs>
            <radialGradient id="qpg-fill" cx="42%" cy="36%" r="68%">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.22" />
              <stop offset="60%" stopColor="var(--accent)" stopOpacity="0.05" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="qpg-vec" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--cta)" />
              <stop offset="100%" stopColor="var(--accent)" />
            </linearGradient>
          </defs>

          <circle cx={CX} cy={CY} r={R} fill="url(#qpg-fill)" stroke="var(--border)" strokeWidth="1" />
          <circle cx={CX} cy={CY} r={R} fill="none" stroke="var(--accent)" strokeWidth="1" opacity="0.35" />

          <line x1={CX} y1={north.y} x2={CX} y2={south.y} stroke="var(--text-muted)" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
          <polyline points={equator.join(' ')} fill="none" stroke="var(--text-muted)" strokeWidth="1" opacity="0.45" />
          <polyline points={meridian.join(' ')} fill="none" stroke="var(--accent)" strokeWidth="1" opacity="0.3" />

          {!tipFront && (
            <line x1={CX} y1={CY} x2={geom.tip.x} y2={geom.tip.y} stroke="url(#qpg-vec)" strokeWidth="2.5" opacity="0.3" />
          )}

          <circle cx={north.x} cy={north.y} r="3" fill="var(--accent)" />
          <circle cx={south.x} cy={south.y} r="3" fill="var(--text-muted)" />
          <text x={north.x} y={north.y - 9} textAnchor="middle" className="bloch-label">|0⟩</text>
          <text x={south.x} y={south.y + 16} textAnchor="middle" className="bloch-label">|1⟩</text>

          {tipFront && (
            <line x1={CX} y1={CY} x2={geom.tip.x} y2={geom.tip.y} stroke="url(#qpg-vec)" strokeWidth="2.8" strokeLinecap="round" />
          )}
          <circle cx={geom.tip.x} cy={geom.tip.y} r="6" fill="var(--cta)" stroke="var(--bg-card)" strokeWidth="1.5">
            <animate attributeName="r" values="6;7.5;6" dur="2.4s" repeatCount="indefinite" />
          </circle>
        </svg>
        <span className="bloch-hint">drag to rotate</span>
      </div>

      <div className="bloch-readout">
        <div className="bloch-state">
          <span className="bloch-state-eq">|ψ⟩ =</span>
          <span className="bloch-amp">{geom.a.toFixed(2)}</span>
          <span className="bloch-ket">|0⟩</span>
          <span className="bloch-plus">+</span>
          <span className="bloch-amp">
            {geom.b.toFixed(2)}{phiDeg > 1 && <em> e<sup>i{phiDeg.toFixed(0)}°</sup></em>}
          </span>
          <span className="bloch-ket">|1⟩</span>
        </div>

        <div className="bloch-probs">
          <div className="bloch-prob">
            <div className="bloch-prob-head"><span>P(0)</span><span>{(geom.a * geom.a * 100).toFixed(0)}%</span></div>
            <div className="bloch-prob-track"><div className="bloch-prob-fill is-zero" style={{ width: `${geom.a * geom.a * 100}%` }} /></div>
          </div>
          <div className="bloch-prob">
            <div className="bloch-prob-head"><span>P(1)</span><span>{(geom.b * geom.b * 100).toFixed(0)}%</span></div>
            <div className="bloch-prob-track"><div className="bloch-prob-fill is-one" style={{ width: `${geom.b * geom.b * 100}%` }} /></div>
          </div>
        </div>

        <div className="bloch-presets">
          {PRESETS.map((p) => (
            <button key={p.label} type="button" className="bloch-preset" onClick={() => { setTheta(p.theta); setPhi(p.phi) }}>
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
