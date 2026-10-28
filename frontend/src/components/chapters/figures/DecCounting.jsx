import { useState } from 'react'
import { unitaryParameters, cnotLowerBound, qftTwoQubitGates } from '../../../lib/quantum/decompose.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - parameters against gates, on a log scale.
 *
 * For n qubits: the 4^n − 1 real parameters of a unitary, the CNOTs that
 * almost every unitary needs (at least ⌈(4^n − 3n − 1)/4⌉, Shende, Markov and
 * Bullock 2004), and the n(n − 1)/2 two-qubit gates of the quantum Fourier
 * transform, a circuit an algorithm actually uses.
 */

const W = 300
const H = 170
const L = 36
const B = 24
const NMAX = 12
const YMAX = 8 // up to 10^8
const sx = (n) => L + ((W - L - 12) * (n - 1)) / (NMAX - 1)
const sy = (v) => H - B - ((H - B - 12) * Math.log10(Math.max(1, v))) / YMAX
const fmtN = (v) => v.toLocaleString('en-US')

const SERIES = [
  { k: 'params', label: 'parameters 4ⁿ − 1', f: unitaryParameters, tone: 'var(--text-secondary)', dash: '4 3' },
  { k: 'cnot', label: 'CNOTs for most unitaries', f: cnotLowerBound, tone: 'var(--ch-accent)' },
  { k: 'qft', label: 'QFT controlled-phase gates', f: qftTwoQubitGates, tone: 'var(--signal)' },
]

export default function DecCounting() {
  const [n, setN] = useState(3)
  const ns = Array.from({ length: NMAX }, (_, i) => i + 1)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Qubits n</span>
          <input type="range" min="1" max={NMAX} step="1" value={n} onChange={(e) => setN(Number(e.target.value))} aria-label="Qubits n" aria-valuetext={String(n)} />
          <b>{n}</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ width: '100%', maxWidth: '22rem', display: 'block', marginInline: 'auto' }}
        aria-label={`At n = ${n}: ${fmtN(unitaryParameters(n))} parameters, at least ${fmtN(cnotLowerBound(n))} CNOTs for most unitaries, ${qftTwoQubitGates(n)} controlled-phase gates in the QFT.`}>
        <line x1={L} y1={H - B} x2={W - 8} y2={H - B} stroke="var(--border)" />
        <line x1={L} y1="8" x2={L} y2={H - B} stroke="var(--border)" />
        {[[0, '1'], [2, '10²'], [4, '10⁴'], [6, '10⁶'], [8, '10⁸']].map(([e, label]) => (
          <text key={e} x={L - 4} y={sy(10 ** e) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{label}</text>
        ))}
        {[1, 4, 8, 12].map((v) => (
          <text key={v} x={sx(v)} y={H - B + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <text x={(W + L) / 2} y={H - 2} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">qubits n</text>
        <line x1={sx(n)} y1="8" x2={sx(n)} y2={H - B} stroke="var(--border)" strokeDasharray="2 3" />
        {SERIES.map((s) => (
          <g key={s.k}>
            <polyline points={ns.map((m) => `${sx(m)},${sy(s.f(m))}`).join(' ')} fill="none" stroke={s.tone} strokeWidth="2" strokeDasharray={s.dash} />
            <circle cx={sx(n)} cy={sy(s.f(n))} r="3.5" fill={s.tone} />
          </g>
        ))}
        {SERIES.map((s, i) => (
          <g key={s.k} transform={`translate(${L + 8}, ${14 + i * 12})`}>
            <line x1="0" y1="-3" x2="12" y2="-3" stroke={s.tone} strokeWidth="2" strokeDasharray={s.dash} />
            <text x="16" y="0" fontSize="8" fill="var(--text-secondary)">{s.label}</text>
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Parameters: <b>{fmtN(unitaryParameters(n))}</b></span>
        <span>CNOTs, most unitaries: <b>at least {fmtN(cnotLowerBound(n))}</b></span>
        <span>QFT controlled phases: <b>{qftTwoQubitGates(n)}</b></span>
      </p>
      <SettledReadout text={`${n} qubits: ${fmtN(unitaryParameters(n))} parameters, at least ${fmtN(cnotLowerBound(n))} CNOTs, QFT ${qftTwoQubitGates(n)}.`} />
    </div>
  )
}
