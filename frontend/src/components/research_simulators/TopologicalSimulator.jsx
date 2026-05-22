import { useState } from 'react'
import { GitCommit, History } from 'lucide-react'

export default function TopologicalSimulator({ simulation }) {
  const [braidPath, setBraidPath] = useState([])
  const [isBraiding, setIsBraiding] = useState(false)

  const handleBraid = (point) => {
    setIsBraiding(true)
    setBraidPath(prev => [...prev, point])
    setTimeout(() => setIsBraiding(false), 500)
  }

  const reset = () => setBraidPath([])

  const getLogicalState = () => {
    const len = braidPath.length
    if (len === 0) return '|0⟩_L'
    if (len % 4 === 1) return '(|0⟩_L + |1⟩_L)/√2'
    if (len % 4 === 2) return '|1⟩_L'
    if (len % 4 === 3) return '(|0⟩_L - |1⟩_L)/√2'
    return '|0⟩_L'
  }

  return (
    <div className="space-y-6">
      <div className="soft-panel p-5">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>Logical Qubit State</h4>
          <div className="flex items-center gap-3">
            <span className="font-mono px-3 py-1 rounded-full text-lg"
              style={{ background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid rgba(var(--accent-rgb), 0.2)' }}>
              {getLogicalState()}
            </span>
            {braidPath.length > 0 && (
              <button onClick={reset} title="Reset Braids" style={{ color: 'var(--text-muted)', cursor: 'pointer', background: 'none', border: 'none' }}>
                <History size={18} />
              </button>
            )}
          </div>
        </div>

        <div className="mt-8 rounded-xl overflow-hidden p-8 relative flex justify-center items-center h-64"
          style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
          <div className="flex gap-12 relative z-10">
            {[0, 1, 2].map(id => (
              <div key={id} className="flex flex-col items-center gap-2">
                <button
                  onClick={() => handleBraid(id)}
                  className="w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all"
                  style={{
                    borderColor: 'var(--accent)',
                    background: isBraiding ? 'rgba(var(--accent-rgb), 0.15)' : 'rgba(var(--accent-rgb), 0.1)',
                    transform: isBraiding ? 'scale(0.9)' : undefined,
                    boxShadow: isBraiding ? 'none' : '0 0 15px rgba(var(--accent-rgb), 0.4)',
                    cursor: 'pointer',
                  }}
                >
                  <GitCommit style={{ color: 'var(--accent)' }} />
                </button>
                <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>Anyon {id + 1}</span>
              </div>
            ))}
          </div>

          <div className="absolute inset-x-0 bottom-0 top-[60%] pointer-events-none flex justify-center opacity-50">
            <svg width="300" height="100" viewBox="0 0 300 100">
              {braidPath.map((point, idx) => {
                if (idx === 0) return null
                const prev = braidPath[idx - 1]
                return (
                  <path key={idx}
                    d={`M ${prev * 100 + 50} 0 Q ${prev * 100 + 50} 50 ${point * 100 + 50} 100`}
                    stroke="rgba(var(--accent-rgb), 0.6)" strokeWidth="3" fill="none" strokeLinecap="round" />
                )
              })}
            </svg>
          </div>
        </div>

        <div className="mt-6 p-4 rounded-lg" style={{ background: 'var(--surface-soft)', border: '1px solid var(--border)' }}>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            <strong>Braid History:</strong> {braidPath.length === 0 ? 'None' : braidPath.map(p => `A${p+1}`).join(' → ')}
          </p>
          <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
            In a real topological quantum computer, specific braiding sequences correspond to applying logical gates like Hadamard or CNOT.
          </p>
        </div>
      </div>
    </div>
  )
}
