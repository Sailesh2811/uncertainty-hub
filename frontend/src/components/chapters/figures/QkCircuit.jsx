/**
 * A small circuit drawing for the OpenQASM and Qiskit figures (Qk...).
 *
 * Draws a circuit in the lib/programming/qasm.js shape: one wire per qubit
 * (qubit 0 on top, as Qiskit draws it), one column per operation, an
 * optional classical wire, and the operation at `highlight` in the signal
 * colour. Barriers draw as a dashed line across the wires they name.
 */
const LEFT = 46
const STEP = 50
const ROW = 40
const TOP = 24

export default function QkCircuit({ circ, highlight = -1, label = 'Circuit diagram', maxWidth = '22rem' }) {
  const n = circ.qubits
  const hasC = Boolean(circ.clbits)
  const cols = circ.ops.length
  const W = LEFT + STEP * cols + 30
  const H = TOP + ROW * (n - 1) + (hasC ? ROW + 10 : 0) + 24
  const y = (q) => TOP + ROW * q
  const cy = TOP + ROW * n + 6
  const x = (i) => LEFT + STEP * i + STEP / 2

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}
      style={{ maxWidth, width: '100%', display: 'block', margin: '0 auto' }}>
      {Array.from({ length: n }, (_, q) => (
        <g key={q}>
          <text x={8} y={y(q) + 4} fontSize="11" fill="var(--text-muted)" fontFamily="var(--font-mono)">q{q}</text>
          <line x1={LEFT - 8} y1={y(q)} x2={W - 12} y2={y(q)} stroke="var(--border-strong)" />
        </g>
      ))}
      {hasC && (
        <g>
          <text x={8} y={cy + 4} fontSize="11" fill="var(--text-muted)" fontFamily="var(--font-mono)">c</text>
          <line x1={LEFT - 8} y1={cy - 2} x2={W - 12} y2={cy - 2} stroke="var(--border-strong)" />
          <line x1={LEFT - 8} y1={cy + 2} x2={W - 12} y2={cy + 2} stroke="var(--border-strong)" />
        </g>
      )}
      {circ.ops.map((op, i) => {
        const on = i === highlight
        const ink = on ? 'var(--signal)' : 'var(--ch-accent)'
        const cx = x(i)
        if (op.name === 'barrier') {
          const ys = op.qubits.map(y)
          return (
            <line key={i} x1={cx} y1={Math.min(...ys) - 14} x2={cx} y2={Math.max(...ys) + 14}
              stroke={on ? 'var(--signal)' : 'var(--text-muted)'} strokeDasharray="4 3" strokeWidth={on ? 2 : 1} />
          )
        }
        if (op.name === 'cx') {
          const [ctl, tgt] = op.qubits
          return (
            <g key={i}>
              <line x1={cx} y1={y(ctl)} x2={cx} y2={y(tgt)} stroke={ink} strokeWidth="2" />
              <circle cx={cx} cy={y(ctl)} r="4.5" fill={ink} />
              <circle cx={cx} cy={y(tgt)} r="10" fill="var(--surface-code)" stroke={ink} strokeWidth="2" />
              <line x1={cx - 10} y1={y(tgt)} x2={cx + 10} y2={y(tgt)} stroke={ink} strokeWidth="2" />
              <line x1={cx} y1={y(tgt) - 10} x2={cx} y2={y(tgt) + 10} stroke={ink} strokeWidth="2" />
            </g>
          )
        }
        if (op.name === 'measure') {
          const q = op.qubits[0]
          return (
            <g key={i}>
              <line x1={cx} y1={y(q) + 13} x2={cx} y2={cy - 3} stroke={ink} strokeWidth="1.5" />
              <rect x={cx - 13} y={y(q) - 13} width="26" height="26" rx="3" fill="var(--surface-code)" stroke={ink} strokeWidth="2" />
              <path d={`M ${cx - 8} ${y(q) + 5} A 8 8 0 0 1 ${cx + 8} ${y(q) + 5}`} fill="none" stroke={ink} strokeWidth="1.5" />
              <line x1={cx} y1={y(q) + 5} x2={cx + 6} y2={y(q) - 5} stroke={ink} strokeWidth="1.5" />
              {hasC && <text x={cx + 4} y={cy + 16} fontSize="9" fill="var(--text-muted)" fontFamily="var(--font-mono)">{op.clbits[0]}</text>}
            </g>
          )
        }
        const q = op.qubits[0]
        const text = op.name.toUpperCase()
        return (
          <g key={i}>
            <rect x={cx - 15} y={y(q) - 13} width="30" height="26" rx="3" fill="var(--surface-code)" stroke={ink} strokeWidth="2" />
            <text x={cx} y={y(q) + 4} fontSize="11" textAnchor="middle" fill={ink} fontFamily="var(--font-mono)">{text}</text>
          </g>
        )
      })}
    </svg>
  )
}
