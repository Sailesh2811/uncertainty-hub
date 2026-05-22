import { useState } from 'react'
import { FlaskConical } from 'lucide-react'

export default function QuantumChemistrySimulator({ simulation }) {
  const [distance, setDistance] = useState(0.74)

  const D_e = 0.174
  const a = 1.94
  const r_e = 0.74
  const energy = D_e * Math.pow(1 - Math.exp(-a * (distance - r_e)), 2) - D_e

  return (
    <div className="space-y-6">
      <div className="soft-panel p-5">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-bold text-lg flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <FlaskConical size={20} style={{ color: 'var(--accent)' }} />
            H₂ Molecule Energy
          </h4>
          <span className="font-mono px-3 py-1 rounded-full text-sm"
            style={{ background: 'var(--accent-dim)', color: 'var(--accent)' }}>
            E = {energy.toFixed(4)} Hartree
          </span>
        </div>

        <div className="relative pt-6 pb-2">
          <input type="range" min="0.3" max="2.5" step="0.05" value={distance}
            onChange={(e) => setDistance(Number(e.target.value))}
            className="w-full h-2 rounded-lg appearance-none cursor-pointer"
            style={{ background: 'var(--surface-muted)' }} />
          <div className="flex justify-between text-xs mt-2 font-mono" style={{ color: 'var(--text-muted)' }}>
            <span>R = 0.3 Å</span>
            <span style={{ color: distance === 0.74 ? 'var(--accent)' : undefined }}>R = {distance.toFixed(2)} Å</span>
            <span>R = 2.5 Å</span>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 rounded-xl p-4 flex flex-col justify-center items-center min-h-[160px]"
            style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            <h5 className="text-xs font-bold mb-4 uppercase" style={{ color: 'var(--text-muted)' }}>Atomic Structure</h5>
            <div className="relative w-full h-12 flex justify-center items-center opacity-80">
              <div className="absolute w-6 h-6 rounded-full"
                style={{ background: 'var(--accent)', boxShadow: '0 0 10px rgba(var(--accent-rgb), 0.6)', transform: `translateX(-${Math.max(10, distance * 20)}px)` }} />
              <div className="absolute h-1"
                style={{ background: 'var(--accent-dim)', width: `${Math.max(0, distance * 40 - 12)}px`, opacity: distance < 2.0 ? 1 : 0 }} />
              <div className="absolute w-6 h-6 rounded-full"
                style={{ background: 'var(--accent)', boxShadow: '0 0 10px rgba(var(--accent-rgb), 0.6)', transform: `translateX(${Math.max(10, distance * 20)}px)` }} />
            </div>
          </div>

          <div className="md:col-span-2 rounded-xl overflow-hidden p-4 relative min-h-[160px]"
            style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            <h5 className="text-xs font-bold mb-2 uppercase" style={{ color: 'var(--text-muted)' }}>Potential Energy Surface</h5>
            <div className="absolute inset-0 pt-8 px-4 pb-2">
              <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="none">
                <line x1="10" y1="90" x2="100" y2="90" stroke="var(--border)" strokeWidth="1" />
                <line x1="10" y1="10" x2="100" y2="10" stroke="var(--border)" strokeWidth="1" strokeDasharray="2 2" />
                <line x1="10" y1="80" x2="100" y2="80" stroke="rgba(var(--accent-rgb), 0.3)" strokeWidth="1" strokeDasharray="4 4" />
                <path d="M 12 10 Q 15 80 20 80 T 100 20" fill="none" stroke="var(--border)" strokeWidth="2" />
                <circle
                  cx={10 + ((distance - 0.3) / 2.2) * 90}
                  cy={80 - ((energy + D_e) / D_e) * 70 + 70}
                  r="4" fill="var(--accent)"
                  style={{ transition: 'all 0.1s ease-out' }} />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
