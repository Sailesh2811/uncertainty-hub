import { useState, useCallback } from 'react'
import { ShieldCheck, BugPlay } from 'lucide-react'

export default function FaultTolerantSimulator({ simulation }) {
  const [noiseLevel, setNoiseLevel] = useState(10)
  const [grid, setGrid] = useState(Array(9).fill({ error: false, corrected: false }))

  const injectErrors = useCallback(() => {
    const newGrid = grid.map(() => {
      const isError = Math.random() < (noiseLevel / 100)
      return { error: isError, corrected: false }
    })
    setGrid(newGrid)
  }, [noiseLevel, grid])

  const correctErrors = useCallback(() => {
    const newGrid = grid.map(cell => {
      if (cell.error) return { error: false, corrected: true }
      return cell
    })
    setGrid(newGrid)
  }, [grid])

  const errorCount = grid.filter(c => c.error).length

  function cellStyle(cell) {
    if (cell.error) return { background: 'var(--danger-soft)', border: '2px solid var(--danger)', color: 'var(--danger)', boxShadow: '0 0 15px rgba(var(--danger-rgb), 0.5)', transform: 'scale(1.1)' }
    if (cell.corrected) return { background: 'var(--success-soft)', border: '2px solid var(--success)', color: 'var(--success)' }
    return { background: 'var(--surface-soft)', border: '1px solid var(--border)', color: 'var(--text-muted)' }
  }

  return (
    <div className="space-y-6">
      <div className="soft-panel p-5">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-bold text-lg flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            Surface Code Patch
          </h4>
          <span className="font-mono px-3 py-1 rounded-full text-sm"
            style={errorCount > 0
              ? { background: 'var(--danger-soft)', color: 'var(--danger)', border: '1px solid var(--danger-border)' }
              : { background: 'var(--success-soft)', color: 'var(--success)', border: '1px solid var(--success-border)' }
            }>
            {errorCount > 0 ? `${errorCount} Errors Detected` : 'Logical State Safe'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-6">
          <div className="flex flex-col gap-6">
            <div className="rounded-xl p-4" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
              <label className="text-sm font-semibold mb-2 block" style={{ color: 'var(--text-secondary)' }}>
                Noise Probability: {noiseLevel}%
              </label>
              <input type="range" min="0" max="50" value={noiseLevel}
                onChange={(e) => setNoiseLevel(Number(e.target.value))}
                className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                style={{ background: 'var(--surface-muted)' }} />
            </div>

            <div className="flex gap-4">
              <button onClick={injectErrors}
                className="flex-1 rounded-lg py-3 flex items-center justify-center gap-2 transition-colors"
                style={{ background: 'var(--surface-soft)', border: '1px solid var(--border)', color: 'var(--text-primary)', cursor: 'pointer' }}>
                <BugPlay size={18} style={{ color: 'var(--cta)' }} />
                Inject Noise
              </button>
              <button onClick={correctErrors} disabled={errorCount === 0}
                className="flex-1 rounded-lg py-3 flex items-center justify-center gap-2 transition-colors font-medium"
                style={errorCount > 0
                  ? { background: 'var(--success)', color: 'white', cursor: 'pointer', boxShadow: '0 0 15px rgba(var(--success-rgb), 0.3)' }
                  : { background: 'var(--surface-soft)', color: 'var(--text-muted)', cursor: 'not-allowed', border: '1px solid var(--border)' }
                }>
                <ShieldCheck size={18} />
                Run Decoder
              </button>
            </div>

            <div className="text-sm leading-relaxed p-4 rounded-lg"
              style={{ color: 'var(--text-muted)', background: 'var(--surface-soft)' }}>
              <p>Physical Error Rate (p) must remain below the <strong style={{ color: 'var(--text-primary)' }}>fault-tolerance threshold</strong> (~1% for surface codes) for error correction to successfully scale.</p>
            </div>
          </div>

          <div className="flex justify-center items-center p-4 rounded-xl"
            style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            <div className="grid grid-cols-3 gap-3">
              {grid.map((cell, idx) => (
                <div key={idx}
                  className="w-16 h-16 rounded-xl flex justify-center items-center text-xs font-mono transition-all duration-300"
                  style={cellStyle(cell)}>
                  {cell.error ? 'ERR' : cell.corrected ? 'FIX' : 'Id'}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
