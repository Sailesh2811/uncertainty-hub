import { useState, useCallback, useEffect, useRef } from 'react'

/**
 * Dilution refrigerator illustration — Qrivara-inspired.
 * Each stage is a 3D cylinder (top ellipse + side walls + bottom ellipse).
 * Vertical rods, bolt connectors, wavy heat exchangers, radiation shield label.
 */

const STAGES = [
  { y: 0,   w: 200, h: 50, depth: 28, label: '300 K',  warm: true },
  { y: 90,  w: 180, h: 45, depth: 26, label: '50 K',   warm: true },
  { y: 185, w: 160, h: 42, depth: 24, label: '4 K',    warm: true },
  { y: 280, w: 130, h: 38, depth: 20, label: 'Still',   warm: false },
  { y: 365, w: 105, h: 34, depth: 17, label: '100 mK', warm: false },
  { y: 440, w: 80,  h: 28, depth: 14, label: '15 mK',  warm: false },
]

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)) }

function CylinderStage({ cx, y, w, h, depth, label, warm, skew }) {
  const rx = w / 2 * (1 + Math.abs(skew) * 0.12)
  const ry = depth / 2
  const xShift = skew * w * 0.08
  const x = cx + xShift
  const color = warm ? '#C47A30' : '#06B6D4'
  const fillOpacity = warm ? 0.12 : 0.1
  const strokeOpacity = warm ? 0.55 : 0.5

  return (
    <g>
      {/* Side walls */}
      <line x1={x - rx} y1={y} x2={x - rx} y2={y + h} stroke={color} strokeWidth="1.2" opacity={strokeOpacity} />
      <line x1={x + rx} y1={y} x2={x + rx} y2={y + h} stroke={color} strokeWidth="1.2" opacity={strokeOpacity} />

      {/* Bottom ellipse (back) */}
      <ellipse cx={x} cy={y + h} rx={rx} ry={ry} fill={`rgba(${warm ? '196,122,48' : '6, 182, 212'}, ${fillOpacity * 0.6})`}
        stroke={color} strokeWidth="1" opacity={strokeOpacity * 0.6} />

      {/* Side fill */}
      <rect x={x - rx} y={y} width={rx * 2} height={h}
        fill={`rgba(${warm ? '196,122,48' : '6, 182, 212'}, ${fillOpacity * 0.5})`} />

      {/* Top ellipse */}
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`rgba(${warm ? '196,122,48' : '6, 182, 212'}, ${fillOpacity})`}
        stroke={color} strokeWidth="1.5" opacity={strokeOpacity + 0.15} />

      {/* Inner ring on top */}
      <ellipse cx={x} cy={y} rx={rx * 0.7} ry={ry * 0.7} fill="none"
        stroke={color} strokeWidth="0.6" opacity={strokeOpacity * 0.4} />

      {/* Bolt dots on top ellipse */}
      {[-0.85, -0.5, -0.15, 0.15, 0.5, 0.85].map((p, i) => (
        <circle key={i} cx={x + p * rx} cy={y - Math.sqrt(1 - p * p) * ry * 0.3}
          r="2.2" fill={color} opacity={strokeOpacity * 0.7} />
      ))}

      {/* Temperature label */}
      <text x={x + rx + 18} y={y + h / 2 + 4} fill="#8C857E" fontSize="11"
        fontFamily="JetBrains Mono, monospace" fontWeight="600">
        {label}
      </text>
    </g>
  )
}

function VerticalRods({ cx, stages, skew }) {
  const rods = [-0.35, 0.35]
  return rods.map((side, ri) => {
    const topStage = stages[0]
    const botStage = stages[stages.length - 1]
    const x1 = cx + skew * topStage.w * 0.08 + side * topStage.w / 2 * 0.7
    const x2 = cx + skew * botStage.w * 0.08 + side * botStage.w / 2 * 0.7
    return (
      <line key={ri} x1={x1} y1={50 + topStage.h} x2={x2} y2={50 + botStage.y + botStage.h}
        stroke="#C47A30" strokeWidth="1" strokeDasharray="6 4" opacity="0.25" />
    )
  })
}

function HeatExchangers({ cx, y, skew, w }) {
  const xShift = skew * w * 0.08
  const x = cx + xShift
  return (
    <g>
      {[-1, 1].map(side => (
        <path key={side}
          d={`M${x + side * 20} ${y} q${side * 5} 5 0 10 q${side * -5} 5 0 10 q${side * 5} 5 0 10`}
          stroke="#C47A30" strokeWidth="1.5" fill="none" opacity="0.35" strokeLinecap="round" />
      ))}
      {/* Small boxes (connectors) */}
      {[-1, 1].map(side => (
        <rect key={`b${side}`} x={x + side * 16 - 4} y={y - 5} width="8" height="8" rx="1.5"
          fill="#C47A30" opacity="0.25" />
      ))}
    </g>
  )
}

export default function QuantumComputer3D() {
  const [rot, setRot] = useState({ x: 12, y: -18 })
  // gentle idle sway, paused while the user is dragging
  const [sway, setSway] = useState(0)
  const draggingRef = useRef(false)

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) return undefined
    let raf
    const start = performance.now()
    const tick = (now) => {
      if (!draggingRef.current) {
        setSway(Math.sin((now - start) / 2600) * 14)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  // Drag to orbit. The move/up handlers are local to the gesture so they close
  // over the start point directly and unbind themselves on pointer-up.
  const onPointerDown = useCallback((e) => {
    e.preventDefault()
    draggingRef.current = true
    setSway(0)
    const start = { sx: e.clientX, sy: e.clientY, sr: { ...rot } }

    const onMove = (ev) => {
      setRot({
        x: clamp(start.sr.x + (ev.clientY - start.sy) * 0.3, -30, 40),
        y: clamp(start.sr.y + (ev.clientX - start.sx) * 0.4, -60, 60),
      })
    }
    const onUp = () => {
      draggingRef.current = false
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }, [rot])

  // sway is frozen to 0 while dragging (see onPointerDown), so this stays a
  // pure render with no ref access.
  const skew = clamp((rot.y + sway) / 60, -1, 1)
  const cx = 190
  const baseY = 50

  return (
    <div className="qc3d-container">
      <div className="qc3d-viewport"
        onPointerDown={onPointerDown}
        role="img" aria-label="Dilution refrigerator" tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setRot(r => ({ ...r, y: clamp(r.y - 5, -60, 60) }))
          if (e.key === 'ArrowRight') setRot(r => ({ ...r, y: clamp(r.y + 5, -60, 60) }))
          if (e.key === 'ArrowUp') setRot(r => ({ ...r, x: clamp(r.x - 5, -30, 40) }))
          if (e.key === 'ArrowDown') setRot(r => ({ ...r, x: clamp(r.x + 5, -30, 40) }))
        }}
      >
        <svg viewBox="0 0 400 570" className="qc3d-svg">
          <defs>
            <radialGradient id="qc-glow" cx="50%" cy="45%" r="50%">
              <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Background glow */}
          <circle cx={cx} cy="280" r="220" fill="url(#qc-glow)" />

          {/* Radiation shield label (vertical text on left) */}
          <text x="22" y="300" fill="#C47A30" fontSize="10" fontFamily="JetBrains Mono, monospace"
            fontWeight="600" opacity="0.4" transform="rotate(-90, 22, 300)" textAnchor="middle">
            radiation shield
          </text>
          {/* Shield line */}
          <line x1="38" y1={baseY + 10} x2="38" y2={baseY + 340} stroke="#C47A30"
            strokeWidth="1" strokeDasharray="4 6" opacity="0.2" />

          {/* Vertical support rods */}
          <VerticalRods cx={cx} stages={STAGES} skew={skew} />

          {/* Cooling stages (bottom to top for layering) */}
          {[...STAGES].reverse().map((stage, revIdx) => {
            const idx = STAGES.length - 1 - revIdx
            return (
              <CylinderStage key={idx} cx={cx} y={baseY + stage.y}
                w={stage.w} h={stage.h} depth={stage.depth}
                label={stage.label} warm={stage.warm} skew={skew} />
            )
          })}

          {/* Heat exchangers between stages 2-3 and 3-4 */}
          <HeatExchangers cx={cx} y={baseY + 155} skew={skew} w={160} />
          <HeatExchangers cx={cx} y={baseY + 250} skew={skew} w={130} />

          {/* Qubit control signals flowing down toward the QPU */}
          {(() => {
            const topY = baseY + 70
            const botY = baseY + 478
            const beams = [-14, 0, 14]
            return (
              <g>
                {beams.map((dx, i) => {
                  const x1 = cx + skew * 8 + dx
                  const x2 = cx + skew * 20 + dx * 0.5
                  return (
                    <g key={i}>
                      <line x1={x1} y1={topY} x2={x2} y2={botY} stroke="#06B6D4" strokeWidth="1" opacity="0.12" />
                      <circle r="2.6" fill="#67E8F9">
                        <animateMotion
                          dur={`${2.4 + i * 0.5}s`}
                          begin={`${i * 0.7}s`}
                          repeatCount="indefinite"
                          path={`M${x1} ${topY} L${x2} ${botY}`}
                        />
                        <animate attributeName="opacity" values="0;0.9;0.9;0" dur={`${2.4 + i * 0.5}s`} begin={`${i * 0.7}s`} repeatCount="indefinite" />
                      </circle>
                    </g>
                  )
                })}
              </g>
            )
          })()}

          {/* QPU at bottom */}
          {(() => {
            const qY = baseY + 490
            const qX = cx + skew * 20
            return (
              <g>
                {/* QPU glow */}
                <circle cx={qX} cy={qY} r="28" fill="#06B6D4" opacity="0.06">
                  <animate attributeName="r" values="24;32;24" dur="3s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.04;0.1;0.04" dur="3s" repeatCount="indefinite" />
                </circle>
                {/* QPU box */}
                <rect x={qX - 22} y={qY - 14} width="44" height="28" rx="5"
                  fill="#06B6D4" opacity="0.15" stroke="#06B6D4" strokeWidth="1.5" />
                {/* QPU grid */}
                {[-8, 0, 8].map(dx => (
                  <circle key={dx} cx={qX + dx} cy={qY} r="3" fill="#06B6D4" opacity="0.5" />
                ))}
                {[-8, 0, 8].map(dx => (
                  <circle key={`b${dx}`} cx={qX + dx} cy={qY - 7} r="1.5" fill="#06B6D4" opacity="0.3" />
                ))}
                {/* Label */}
                <text x={qX} y={qY + 30} textAnchor="middle" fill="#06B6D4"
                  fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  QPU
                </text>
              </g>
            )
          })()}
        </svg>
      </div>
    </div>
  )
}
