import { useState, useRef, useCallback } from 'react'
import { RotateCcw } from 'lucide-react'

/**
 * QuantumComputer3D — Interactive 3D dilution refrigerator illustration.
 * Pure SVG with drag-to-rotate. Inspired by IBM/Qrivara cryostat visuals.
 * Renders cooling stages from 300K down to 15mK QPU.
 */

const STAGES = [
  { y: 0,   rx: 90, ry: 28, label: '300 K',   name: 'Room temp plate' },
  { y: 55,  rx: 78, ry: 24, label: '50 K',    name: '1st stage' },
  { y: 115, rx: 64, ry: 20, label: '4 K',     name: '2nd stage' },
  { y: 175, rx: 50, ry: 16, label: 'Still',    name: 'Still plate' },
  { y: 230, rx: 38, ry: 12, label: '100 mK',  name: 'Cold plate' },
  { y: 275, rx: 28, ry: 9,  label: '15 mK',   name: 'Mixing chamber' },
]

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val))
}

export default function QuantumComputer3D() {
  const [rotation, setRotation] = useState({ x: 12, y: -18 })
  const dragRef = useRef(null)
  const containerRef = useRef(null)

  const onPointerDown = useCallback((e) => {
    e.preventDefault()
    dragRef.current = { startX: e.clientX, startY: e.clientY, startRot: { ...rotation } }
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
  }, [rotation])

  const onPointerMove = useCallback((e) => {
    if (!dragRef.current) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    setRotation({
      x: clamp(dragRef.current.startRot.x + dy * 0.3, -30, 40),
      y: clamp(dragRef.current.startRot.y + dx * 0.4, -60, 60),
    })
  }, [])

  const onPointerUp = useCallback(() => {
    dragRef.current = null
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
  }, [onPointerMove])

  const resetView = () => setRotation({ x: 12, y: -18 })

  // Perspective transform factors from rotation
  const rx = rotation.x
  const ry = rotation.y
  const skewFactor = ry / 60 // -1 to 1
  const tiltFactor = rx / 40  // ~0 to 1

  const cx = 160 // center x in SVG
  const baseY = 40

  return (
    <div className="qc3d-container">
      <div className="qc3d-header">
        <div>
          <p className="qc3d-title">3D Quantum Computer</p>
          <p className="qc3d-subtitle">Drag to rotate, or use the button to reset.</p>
        </div>
        <button className="qc3d-reset" onClick={resetView}>
          <RotateCcw size={14} /> Reset view
        </button>
      </div>

      <div
        className="qc3d-viewport"
        ref={containerRef}
        onPointerDown={onPointerDown}
        role="img"
        aria-label="Interactive 3D quantum computer dilution refrigerator"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setRotation(r => ({ ...r, y: clamp(r.y - 5, -60, 60) }))
          if (e.key === 'ArrowRight') setRotation(r => ({ ...r, y: clamp(r.y + 5, -60, 60) }))
          if (e.key === 'ArrowUp') setRotation(r => ({ ...r, x: clamp(r.x - 5, -30, 40) }))
          if (e.key === 'ArrowDown') setRotation(r => ({ ...r, x: clamp(r.x + 5, -30, 40) }))
        }}
      >
        <svg viewBox="0 0 320 380" className="qc3d-svg">
          <defs>
            <radialGradient id="qc-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.08" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Background glow */}
          <circle cx={cx} cy="200" r="160" fill="url(#qc-glow)" />

          {/* Vertical support rods (wiring) */}
          {[-1, 1].map(side => {
            const xOff = side * 12 * (1 + skewFactor * side * 0.3)
            return (
              <line key={side}
                x1={cx + xOff - side * 30} y1={baseY + STAGES[0].y + 10}
                x2={cx + xOff - side * 8} y2={baseY + STAGES[5].y + 30}
                stroke="var(--border)" strokeWidth="1" strokeDasharray="4 3" opacity={0.5} />
            )
          })}

          {/* Cooling stages — bottom to top so top plates draw on top */}
          {[...STAGES].reverse().map((stage, revIdx) => {
            const idx = STAGES.length - 1 - revIdx
            const y = baseY + stage.y

            // Apply perspective: skew the ellipse based on rotation
            const rxAdjusted = stage.rx * (1 + Math.abs(skewFactor) * 0.15)
            const ryAdjusted = stage.ry * (1 - tiltFactor * 0.3)
            const xShift = skewFactor * stage.rx * 0.25

            // Color: top stages are warm (orange-ish), bottom are cool (teal)
            const t = idx / (STAGES.length - 1) // 0=top, 1=bottom
            const plateOpacity = 0.12 + t * 0.15
            const strokeOpacity = 0.3 + t * 0.4

            return (
              <g key={idx}>
                {/* Vertical lines connecting to next stage */}
                {idx < STAGES.length - 1 && (
                  <>
                    <line
                      x1={cx + xShift - rxAdjusted * 0.6} y1={y + ryAdjusted}
                      x2={cx + skewFactor * STAGES[idx + 1].rx * 0.25 - STAGES[idx + 1].rx * (1 + Math.abs(skewFactor) * 0.15) * 0.6}
                      y2={baseY + STAGES[idx + 1].y}
                      stroke="var(--accent)" strokeWidth="0.8" opacity={strokeOpacity * 0.5}
                    />
                    <line
                      x1={cx + xShift + rxAdjusted * 0.6} y1={y + ryAdjusted}
                      x2={cx + skewFactor * STAGES[idx + 1].rx * 0.25 + STAGES[idx + 1].rx * (1 + Math.abs(skewFactor) * 0.15) * 0.6}
                      y2={baseY + STAGES[idx + 1].y}
                      stroke="var(--accent)" strokeWidth="0.8" opacity={strokeOpacity * 0.5}
                    />
                  </>
                )}

                {/* Plate ellipse */}
                <ellipse
                  cx={cx + xShift} cy={y}
                  rx={rxAdjusted} ry={ryAdjusted}
                  fill={t < 0.5 ? `rgba(var(--cta-rgb), ${plateOpacity})` : `rgba(var(--accent-rgb), ${plateOpacity})`}
                  stroke={t < 0.5 ? 'var(--cta)' : 'var(--accent)'}
                  strokeWidth="1.5"
                  opacity={strokeOpacity + 0.2}
                />

                {/* Small circles on plate edges (bolts/connectors) */}
                {[-1, 1].map(s => (
                  <circle key={s}
                    cx={cx + xShift + s * rxAdjusted * 0.75}
                    cy={y}
                    r="2.5"
                    fill={t < 0.5 ? 'var(--cta)' : 'var(--accent)'}
                    opacity={strokeOpacity}
                  />
                ))}

                {/* Temperature label */}
                <text
                  x={cx + xShift + rxAdjusted + 14}
                  y={y + 4}
                  fill="var(--text-muted)"
                  fontSize="9"
                  fontFamily="var(--font-mono)"
                >
                  {stage.label}
                </text>
              </g>
            )
          })}

          {/* QPU chip at the bottom */}
          {(() => {
            const lastStage = STAGES[STAGES.length - 1]
            const qpuY = baseY + lastStage.y + 28
            const qpuShift = skewFactor * lastStage.rx * 0.25
            return (
              <g>
                <rect
                  x={cx + qpuShift - 14} y={qpuY - 7}
                  width="28" height="14"
                  rx="3"
                  fill="var(--accent)"
                  opacity="0.8"
                />
                <text
                  x={cx + qpuShift} y={qpuY + 3}
                  textAnchor="middle"
                  fill="white"
                  fontSize="7"
                  fontWeight="700"
                  fontFamily="var(--font-mono)"
                >
                  QPU
                </text>
                {/* QPU glow */}
                <circle cx={cx + qpuShift} cy={qpuY} r="20"
                  fill="var(--accent)" opacity="0.06">
                  <animate attributeName="r" values="18;24;18" dur="3s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.06;0.12;0.06" dur="3s" repeatCount="indefinite" />
                </circle>
              </g>
            )
          })()}
        </svg>
      </div>
    </div>
  )
}
