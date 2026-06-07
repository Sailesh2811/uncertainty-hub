import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Sparkles } from 'lucide-react'

export default function NotFound() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    let animationId

    // Set canvas dimensions based on parent container size
    const resizeCanvas = () => {
      if (canvas && canvas.parentElement) {
        canvas.width = canvas.parentElement.clientWidth || window.innerWidth
        canvas.height = canvas.parentElement.clientHeight || window.innerHeight
      }
    }
    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)

    // Quantum-themed characters for the rain
    const chars = ['0', '1', '|0⟩', '|1⟩', '|+⟩', '|−⟩', 'Ψ', 'Φ', 'H', 'X', 'Z']
    const fontSize = 14
    const columns = Math.floor(canvas.width / fontSize) + 1
    const drops = Array(columns).fill(0)
    // Speed of each column
    const speeds = Array(columns).fill(0).map(() => 1 + Math.random() * 2)

    const draw = () => {
      // Clear with slight opacity to create fading trails
      ctx.fillStyle = 'rgba(28, 25, 23, 0.12)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      for (let i = 0; i < drops.length; i++) {
        // Pick a random character
        const text = chars[Math.floor(Math.random() * chars.length)]
        
        // Randomly select between Teal and Orange brand colors
        const isTeal = Math.random() > 0.35
        ctx.fillStyle = isTeal ? 'rgba(45, 212, 191, 0.85)' : 'rgba(251, 146, 60, 0.85)'
        ctx.font = `bold ${fontSize}px monospace`
        
        const x = i * fontSize
        const y = drops[i] * fontSize
        
        ctx.fillText(text, x, y)
        
        // Reset drop to the top randomly after it crosses bottom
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
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: 'calc(100vh - 84px)',
        backgroundColor: '#1C1917',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-sans)'
      }}
    >
      {/* Canvas background for pixel rain */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          display: 'block',
          zIndex: 1
        }}
      />

      {/* Glassmorphic Content Card */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          maxWidth: '520px',
          width: '90%',
          padding: '48px 32px',
          borderRadius: '24px',
          background: 'rgba(41, 37, 36, 0.76)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(232, 220, 200, 0.12)',
          textAlign: 'center',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)',
          animation: 'fadeIn 0.6s ease-out'
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            padding: '16px',
            borderRadius: '20px',
            background: 'rgba(251, 146, 60, 0.12)',
            border: '1px solid rgba(251, 146, 60, 0.3)',
            color: '#FDBA74',
            marginBottom: '24px'
          }}
        >
          <Sparkles size={36} className="animate-pulse" />
        </div>

        <h1
          style={{
            fontSize: '64px',
            fontWeight: 900,
            margin: 0,
            color: '#FFF8E7',
            fontFamily: 'var(--font-display)',
            letterSpacing: '-0.02em',
            lineHeight: 1,
            textShadow: '0 4px 12px rgba(0,0,0,0.3)'
          }}
        >
          404
        </h1>

        <h2
          style={{
            fontSize: '22px',
            fontWeight: 700,
            marginTop: '12px',
            marginBottom: '16px',
            color: '#FFF8E7'
          }}
        >
          State Collapsed: Not Found
        </h2>

        <p
          style={{
            fontSize: '15px',
            color: '#D6D3D1',
            lineHeight: '1.7',
            margin: '0 0 32px 0'
          }}
        >
          The qubit has collapsed into an undefined state. The page you are looking for does not exist in this superposition.
        </p>

        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px',
            fontWeight: '700',
            color: '#1C1917',
            background: 'var(--accent)',
            padding: '12px 28px',
            borderRadius: '14px',
            textDecoration: 'none',
            transition: 'all 0.2s',
            boxShadow: '0 4px 14px rgba(45, 212, 191, 0.3)'
          }}
          className="hover:scale-[1.02] hover:brightness-105"
        >
          <ArrowLeft size={16} />
          Return to Dojo
        </Link>
      </div>
    </div>
  )
}
