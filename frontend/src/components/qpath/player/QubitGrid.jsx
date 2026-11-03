// The surface of qubits with its check lights (the error-correction track,
// chapters 3 and 4). `code` is lib/quantum/surfaceCode.js::buildSurfaceCode(d):
// data qubit q sits at row floor(q / d), column q mod d; a straight check
// sits at `pos` [y, x] between its qubits, half outside the grid when it
// watches only two. A qubit in `errors` xor `marks` is drawn flipped; a
// qubit in `marks` carries the reader's ring; a lit check is a measured
// answer and takes --signal; `chains` are the decoder's matches.

const STEP = 60
const OFF = 40
const MARGIN = 30

export default function QubitGrid({ code, errors = new Set(), marks = new Set(), lit = [], chains = [], onTap = null, showX = false, label = 'The grid of qubits' }) {
  const { d, stabs, xStabs = [] } = code
  const size = (d - 1) * STEP + 2 * OFF
  const px = (c) => c * STEP + OFF
  const py = (r) => r * STEP + OFF
  const flipped = (q) => errors.has(q) !== marks.has(q)
  const litChecks = stabs.map((s, i) => (lit[i] ? i + 1 : 0)).filter(Boolean)
  const saidQubits = Array.from({ length: code.nData }, (_, q) => q).filter(flipped)
  const desc = `${label}: ${d} by ${d}, ${litChecks.length ? `checks ${litChecks.join(', ')} lit` : 'no check lit'}${saidQubits.length ? `, flipped: ${saidQubits.join(', ')}` : ''}`
  const Qubit = ({ q, r, c }) => {
    const cls = `qpc-qgrid-data${flipped(q) ? ' is-flipped' : ''}${marks.has(q) ? ' is-marked' : ''}`
    const aria = `Qubit ${q}, row ${r} column ${c}${flipped(q) ? ', flipped' : ''}${marks.has(q) ? ', marked' : ''}`
    if (onTap) {
      return (
        <g className={cls} role="button" tabIndex={0} aria-label={aria} onClick={() => onTap(q)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(q) } }}>
          <circle cx={px(c)} cy={py(r)} r="12" />
          <text x={px(c)} y={py(r) + 4} textAnchor="middle">{q}</text>
        </g>
      )
    }
    return (
      <g className={cls}>
        <circle cx={px(c)} cy={py(r)} r="12" />
        <text x={px(c)} y={py(r) + 4} textAnchor="middle">{q}</text>
      </g>
    )
  }
  return (
    <div className="qpc-qgrid" role="group" aria-label={desc}>
      <svg viewBox={`${-MARGIN} ${-MARGIN} ${size + 2 * MARGIN} ${size + 2 * MARGIN}`}>
        {showX && xStabs.map((s, i) => (
          <rect key={`x${i}`} className="qpc-qgrid-check is-x" x={px(s.pos[1]) - 14} y={py(s.pos[0]) - 14} width="28" height="28" rx="6" />
        ))}
        {stabs.map((s, i) => (
          <g key={`z${i}`} className={`qpc-qgrid-check${lit[i] ? ' is-lit' : ''}`}>
            <rect x={px(s.pos[1]) - 14} y={py(s.pos[0]) - 14} width="28" height="28" rx="6" />
            <text x={px(s.pos[1])} y={py(s.pos[0]) + 4} textAnchor="middle">{i + 1}</text>
          </g>
        ))}
        {chains.map((ch, i) => (
          <polyline key={`c${i}`} className="qpc-qgrid-chain" points={ch.qubits.map((q) => `${px(q % d)},${py(Math.floor(q / d))}`).join(' ')} />
        ))}
        {Array.from({ length: code.nData }, (_, q) => (
          <Qubit key={q} q={q} r={Math.floor(q / d)} c={q % d} />
        ))}
      </svg>
    </div>
  )
}
