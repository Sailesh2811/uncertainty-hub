import { useState } from 'react'
import { Network, Send, Zap } from 'lucide-react'

export default function QuantumNetworkSimulator({ simulation }) {
  const [entangled, setEntangled] = useState(false)
  const [teleporting, setTeleporting] = useState(false)
  const [stateTransmitted, setStateTransmitted] = useState(false)

  const handleEntangle = () => {
    setEntangled(true)
    setStateTransmitted(false)
  }

  const handleTeleport = () => {
    if (!entangled) return
    setTeleporting(true)
    setTimeout(() => {
      setTeleporting(false)
      setEntangled(false)
      setStateTransmitted(true)
    }, 1500)
  }

  const statusStyle = entangled
    ? { background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid rgba(var(--accent-rgb), 0.3)' }
    : stateTransmitted
      ? { background: 'var(--success-soft)', color: 'var(--success)' }
      : { background: 'var(--surface-soft)', color: 'var(--text-muted)' }

  return (
    <div className="space-y-6">
      <div className="soft-panel p-5">
        <div className="flex items-center justify-between mb-8">
          <h4 className="font-bold text-lg flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Network size={20} style={{ color: 'var(--accent)' }} />
            Entanglement Distribution
          </h4>
          <span className="font-mono text-xs px-3 py-1 rounded-full uppercase tracking-wider" style={statusStyle}>
            {entangled ? 'Link Active' : stateTransmitted ? 'Transfer Complete' : 'Nodes Disconnected'}
          </span>
        </div>

        {/* Network Diagram */}
        <div className="relative h-40 flex items-center justify-between px-4 sm:px-12 rounded-xl overflow-hidden mb-8"
          style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
          {/* Node Alice */}
          <div className="relative z-10 flex flex-col items-center gap-2">
            <div className="w-16 h-16 rounded-full flex items-center justify-center font-bold text-lg transition-colors"
              style={stateTransmitted
                ? { background: 'var(--surface-soft)', color: 'var(--text-muted)' }
                : { background: 'var(--accent-dim)', color: 'var(--accent)', border: '2px solid var(--accent)' }
              }>
              {!stateTransmitted && <span className="absolute top-0 right-0 w-4 h-4 rounded-full animate-pulse" style={{ background: 'var(--cta)', filter: 'blur(2px)' }} />}
              Alice
            </div>
            <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{stateTransmitted ? 'Classical' : '|ψ⟩'}</span>
          </div>

          {/* Connection Channel */}
          <div className="flex-1 relative mx-4">
            <div className="h-1 w-full relative overflow-hidden rounded-full" style={{ background: 'var(--surface-muted)' }}>
               {entangled && !teleporting && (
                  <div className="absolute inset-0 w-full animate-pulse" style={{ background: 'rgba(var(--accent-rgb), 0.4)' }} />
               )}
               {teleporting && (
                  <div className="absolute h-full w-1/3 animate-[slideRight_1.5s_ease-in-out_forwards]"
                    style={{ background: 'var(--cta)', filter: 'blur(4px)', boxShadow: '0 0 15px var(--cta)' }} />
               )}
            </div>
            {entangled && !teleporting && (
              <p className="absolute -top-6 w-full text-center text-xs font-mono tracking-widest animate-pulse" style={{ color: 'var(--accent)' }}>
                ~ EPR PAIR SHARED ~
              </p>
            )}
            {teleporting && (
              <p className="absolute -bottom-6 w-full text-center text-xs font-mono" style={{ color: 'var(--cta)' }}>
                Transmitting Classical Bits & Teleporting State...
              </p>
            )}
          </div>

          {/* Node Bob */}
          <div className="relative z-10 flex flex-col items-center gap-2">
            <div className="w-16 h-16 rounded-full flex items-center justify-center font-bold text-lg transition-colors"
              style={stateTransmitted
                ? { background: 'var(--success-soft)', color: 'var(--success)', border: '2px solid var(--success)', boxShadow: '0 0 20px rgba(var(--success-rgb), 0.3)' }
                : { background: 'var(--surface-soft)', color: 'var(--text-muted)', border: '2px solid var(--border)' }
              }>
              {stateTransmitted && <span className="absolute top-0 right-0 w-4 h-4 rounded-full" style={{ background: 'var(--cta)', filter: 'blur(2px)' }} />}
              Bob
            </div>
            <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{stateTransmitted ? '|ψ⟩' : 'Waiting'}</span>
          </div>

          <style>{`
            @keyframes slideRight {
              0% { left: 0%; opacity: 0; }
              10% { opacity: 1; }
              90% { opacity: 1; }
              100% { left: 100%; opacity: 0; }
            }
          `}</style>
        </div>

        <div className="flex gap-4">
          <button onClick={handleEntangle} disabled={entangled || teleporting}
            className="flex-1 rounded-lg py-3 flex items-center justify-center gap-2 font-medium transition-colors"
            style={(!entangled && !teleporting)
              ? { background: 'var(--accent)', color: 'white', cursor: 'pointer' }
              : { background: 'var(--surface-soft)', color: 'var(--text-muted)', border: '1px solid var(--border)', cursor: 'not-allowed' }
            }>
            <Zap size={18} /> Generate Entanglement
          </button>
          <button onClick={handleTeleport} disabled={!entangled || teleporting}
            className="flex-1 rounded-lg py-3 flex items-center justify-center gap-2 font-medium transition-colors"
            style={(entangled && !teleporting)
              ? { background: 'var(--cta)', color: 'white', cursor: 'pointer' }
              : { background: 'var(--surface-soft)', color: 'var(--text-muted)', border: '1px solid var(--border)', cursor: 'not-allowed' }
            }>
            <Send size={18} /> Teleport State
          </button>
        </div>

        {stateTransmitted && (
           <div className="mt-4 text-center">
             <button onClick={() => { setEntangled(false); setStateTransmitted(false) }}
               className="text-sm underline underline-offset-4" style={{ color: 'var(--text-muted)' }}>
               Reset Network
             </button>
           </div>
        )}
      </div>
    </div>
  )
}
