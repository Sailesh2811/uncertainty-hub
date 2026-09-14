import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Sparkles } from 'lucide-react'
import './NotFound.css'

export default function NotFound() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    let animationId

    const resizeCanvas = () => {
      if (canvas && canvas.parentElement) {
        canvas.width = canvas.parentElement.clientWidth || window.innerWidth
        canvas.height = canvas.parentElement.clientHeight || window.innerHeight
      }
    }
    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)

    // Quantum-themed characters for the rain, styled with the live theme
    // tokens (not hardcoded hex) so it repaints correctly in both themes.
    const chars = ['0', '1', '|0⟩', '|1⟩', '|+⟩', '|−⟩', 'Ψ', 'Φ', 'H', 'X', 'Z']
    const fontSize = 15
    const columns = Math.floor(canvas.width / fontSize) + 1
    const drops = Array(columns).fill(0)
    const speeds = Array(columns).fill(0).map(() => 1 + Math.random() * 2)

    const rootStyle = getComputedStyle(document.documentElement)
    const bgRgb = rootStyle.getPropertyValue('--tint-rgb').trim() || '15, 23, 42'
    const accentRgb = rootStyle.getPropertyValue('--accent-rgb').trim() || '37, 99, 235'
    const dangerRgb = rootStyle.getPropertyValue('--danger-rgb').trim() || '190, 24, 93'

    const draw = () => {
      // Fade trails toward the page background colour, not a hardcoded black,
      // so the effect reads correctly in both light and dark theme.
      ctx.fillStyle = `rgba(${bgRgb}, 0.16)`
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      for (let i = 0; i < drops.length; i++) {
        const text = chars[Math.floor(Math.random() * chars.length)]

        const isAccent = Math.random() > 0.35
        ctx.fillStyle = isAccent ? `rgba(${accentRgb}, 0.85)` : `rgba(${dangerRgb}, 0.85)`
        ctx.font = `bold ${fontSize}px monospace`

        const x = i * fontSize
        const y = drops[i] * fontSize

        ctx.fillText(text, x, y)

        if (y > canvas.height && Math.random() > 0.975) {
          drops[i] = 0
          speeds[i] = 1 + Math.random() * 2
        }

        drops[i] += speeds[i]
      }

      animationId = requestAnimationFrame(draw)
    }

    draw()

    return () => {
      window.removeEventListener('resize', resizeCanvas)
      cancelAnimationFrame(animationId)
    }
  }, [])

  return (
    <div className="not-found">
      <canvas ref={canvasRef} className="not-found-canvas" />

      <div className="not-found-card">
        <div className="not-found-icon">
          <Sparkles size={36} className="animate-pulse" />
        </div>

        <h1 className="not-found-code">404</h1>
        <h2 className="not-found-title">This page collapsed into nothing</h2>
        <p className="not-found-copy">
          The page you were looking for does not exist, or it has moved. You
          measured, and this is the outcome. Luckily, you can always start again.
        </p>

        <Link to="/" className="not-found-link">
          <ArrowLeft size={16} />
          Back to the start
        </Link>
      </div>
    </div>
  )
}
