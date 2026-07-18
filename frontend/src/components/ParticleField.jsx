import { useEffect, useRef } from 'react'

/**
 * Ambient "photon field" — a lightweight canvas of drifting particles with
 * faint entanglement links between nearby ones. Sizes itself to its parent
 * element, respects prefers-reduced-motion, and pauses while the tab is hidden.
 *
 * Purely decorative: render it inside an aria-hidden, pointer-events:none layer.
 */

const COLORS = [
  'rgba(6, 182, 212, ',    // quantum cyan (accent)
  'rgba(103, 232, 249, ',  // ice
  'rgba(236, 72, 153, ',   // entanglement pink
  'rgba(148, 163, 184, ',  // slate
]

export default function ParticleField({ density = 24000, maxLinkDist = 130 }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const parent = canvas.parentElement
    const ctx = canvas.getContext('2d')
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    let w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2)
    let particles = []
    let raf = null
    let running = true

    function makeParticles() {
      const count = Math.min(90, Math.max(26, Math.round((w * h) / density)))
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() * 1.8 + 0.8,
        a: Math.random() * 0.5 + 0.25,
        c: COLORS[(Math.random() * COLORS.length) | 0],
      }))
    }

    function resize() {
      const rect = parent.getBoundingClientRect()
      w = Math.max(1, rect.width)
      h = Math.max(1, rect.height)
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      makeParticles()
      if (reduce) draw() // one static frame
    }

    function draw() {
      ctx.clearRect(0, 0, w, h)

      // Links first (behind the dots)
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const p = particles[i], q = particles[j]
          const dx = p.x - q.x, dy = p.y - q.y
          const d2 = dx * dx + dy * dy
          if (d2 < maxLinkDist * maxLinkDist) {
            const t = 1 - Math.sqrt(d2) / maxLinkDist
            ctx.strokeStyle = `rgba(6, 182, 212, ${t * 0.14})`
            ctx.lineWidth = 0.6
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(q.x, q.y)
            ctx.stroke()
          }
        }
      }

      // Glowing dots
      for (const p of particles) {
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4)
        grad.addColorStop(0, `${p.c}${p.a})`)
        grad.addColorStop(1, `${p.c}0)`)
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = `${p.c}${Math.min(1, p.a + 0.35)})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    function step() {
      if (!running) return
      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        if (p.x < -20) p.x = w + 20
        if (p.x > w + 20) p.x = -20
        if (p.y < -20) p.y = h + 20
        if (p.y > h + 20) p.y = -20
      }
      draw()
      raf = requestAnimationFrame(step)
    }

    const ro = new ResizeObserver(resize)
    ro.observe(parent)
    resize()

    if (!reduce) {
      running = true
      raf = requestAnimationFrame(step)
    }

    const onVisibility = () => {
      if (reduce) return
      if (document.hidden) {
        running = false
        if (raf) cancelAnimationFrame(raf)
      } else if (!running) {
        running = true
        raf = requestAnimationFrame(step)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      running = false
      if (raf) cancelAnimationFrame(raf)
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [density, maxLinkDist])

  return <canvas ref={canvasRef} className="about-particles" aria-hidden="true" />
}
