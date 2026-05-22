import { useState, useEffect } from 'react'
import { BrainCircuit, Play } from 'lucide-react'

export default function QMLSimulator({ simulation }) {
  const [running, setRunning] = useState(false)
  const [epoch, setEpoch] = useState(0)
  const [loss, setLoss] = useState(1.0)
  const [accuracy, setAccuracy] = useState(0.4)

  useEffect(() => {
    let timer
    if (running && epoch < 20) {
      timer = setTimeout(() => {
        setEpoch(e => e + 1)
        setLoss(l => Math.max(0.05, l * 0.85))
        setAccuracy(a => Math.min(0.98, a + (0.98 - a) * 0.2))
      }, 300)
    } else if (epoch >= 20) {
      setRunning(false)
    }
    return () => clearTimeout(timer)
  }, [running, epoch])

  const reset = () => { setRunning(false); setEpoch(0); setLoss(1.0); setAccuracy(0.4) }

  return (
    <div className="space-y-6">
      <div className="soft-panel p-5">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => { if (epoch >= 20) reset(); setRunning(!running) }}
              style={{
                background: running ? 'var(--surface-soft)' : 'var(--accent)',
                color: running ? 'var(--text-primary)' : 'white',
                border: `1px solid ${running ? 'var(--border)' : 'var(--accent)'}`,
                padding: '8px 16px', borderRadius: '8px', display: 'flex', alignItems: 'center',
                gap: '8px', fontWeight: 600, fontSize: '14px', transition: 'all 0.2s', cursor: 'pointer',
              }}
            >
              <Play size={16} /> {running ? 'Pause Training' : (epoch >= 20 ? 'Retrain' : 'Start Training')}
            </button>
            <span className="font-mono text-sm" style={{ color: 'var(--text-muted)' }}>Epoch: {epoch}/20</span>
          </div>
          <div className="flex gap-4 font-mono text-sm">
            <div style={{ background: 'var(--danger-soft)', color: 'var(--danger)', padding: '4px 12px', borderRadius: '6px', border: '1px solid var(--danger-border)' }}>
              Loss: {loss.toFixed(3)}
            </div>
            <div style={{ background: 'var(--success-soft)', color: 'var(--success)', padding: '4px 12px', borderRadius: '6px', border: '1px solid var(--success-border)' }}>
              Accuracy: {(accuracy * 100).toFixed(1)}%
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl p-4 aspect-square relative overflow-hidden flex flex-col"
            style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            <h5 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>Classification Decision Boundary</h5>
            <div className="flex-1 relative rounded" style={{
              border: '1px solid var(--border)',
              background: `radial-gradient(circle at 50% 50%, rgba(var(--accent-rgb), ${accuracy * 0.4}) 0%, rgba(var(--cta-rgb), ${accuracy * 0.4}) ${100 - epoch * 2}%)`,
            }}>
              {[['30%','30%'],['40%','20%'],['25%','45%']].map(([t,l], i) => (
                <div key={`a${i}`} className="absolute w-2 h-2 rounded-full" style={{ top: t, left: l, background: 'var(--accent)', boxShadow: '0 0 8px rgba(var(--accent-rgb), 0.8)' }} />
              ))}
              {[['70%','70%'],['60%','80%'],['85%','60%']].map(([t,l], i) => (
                <div key={`b${i}`} className="absolute w-2 h-2 rounded-full" style={{ top: t, left: l, background: 'var(--cta)', boxShadow: '0 0 8px rgba(var(--cta-rgb), 0.8)' }} />
              ))}
            </div>
          </div>

          <div className="rounded-xl p-4 relative overflow-hidden flex flex-col justify-center items-center"
            style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            <BrainCircuit size={48} className={`mb-4 ${running ? 'animate-pulse' : ''}`}
              style={{ color: running ? 'var(--accent)' : 'var(--text-muted)' }} />
            <div className="text-center">
              <h5 className="font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Ansatz Circuit Weights</h5>
              <div className="flex justify-center gap-2 mb-4">
                {['θ₁','θ₂','θ₃'].map(t => (
                  <div key={t} className="w-8 h-8 rounded flex items-center justify-center text-xs font-mono"
                    style={{ background: 'var(--accent-dim)', border: '1px solid rgba(var(--accent-rgb), 0.3)', color: 'var(--accent)' }}>
                    {t}
                  </div>
                ))}
              </div>
              <p className="text-xs max-w-[200px] mx-auto" style={{ color: 'var(--text-muted)' }}>
                {running ? 'Classical optimizer updating gradients...' : 'Ready to start training loop'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
