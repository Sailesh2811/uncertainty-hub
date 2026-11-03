// A circuit drawn the way the Sandbox and every textbook draw it: one wire
// per qubit, time running left to right, a box per one-qubit gate, a dot
// and a plus for CNOT, and a meter where a qubit is measured. Gates are the
// objects lib/qpathMany.js runs ({ kind, on } or { kind: 'CNOT', control,
// target }); a gate with a `label` draws that label. `onSelect(part)` makes
// every part a button (chapter 22 asks the reader to name them); `cursor`
// dims the gates not yet applied.

const COL = 56
const ROW = 44
const LEFT = 40
const BOX = 28


function shortLabel(g) {
  if (g.label) return g.label
  if (g.kind === 'RY') return `R${g.theta > 0 ? '+' : ''}${g.theta}`
  return g.kind
}

export default function CircuitDiagram({ n = 2, gates = [], measure = false, labels = null, onSelect = null, selected = null, cursor = null, label = 'The circuit' }) {
  const meters = measure === true ? Array.from({ length: n }, (_, q) => q) : Array.isArray(measure) ? measure : []
  const cols = gates.length + (meters.length ? 1 : 0)
  const width = LEFT + Math.max(1, cols) * COL + 24
  const height = n * ROW + 8
  const wireY = (q) => 4 + ROW * q + ROW / 2
  const colX = (i) => LEFT + COL * i + COL / 2
  const clickable = typeof onSelect === 'function'
  const sel = (p) => selected && selected.kind === p.kind && selected.index === p.index
  const Part = ({ part, children, x, y, w, h }) =>
    clickable ? (
      <g className={`qpc-circuit-part${sel(part) ? ' is-selected' : ''}`} role="button" tabIndex={0} aria-label={describe(part)} onClick={() => onSelect(part)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(part) } }}>
        <rect className="qpc-circuit-hit" x={x} y={y} width={w} height={h} rx="6" />
        {children}
      </g>
    ) : (
      <g className="qpc-circuit-part">{children}</g>
    )
  const name = (q) => labels?.[q] ?? `q${q}`
  function describe(part) {
    if (part.kind === 'wire') return `Wire ${name(part.index)}`
    if (part.kind === 'cnot') return `CNOT, control ${name(part.gate.control)}, target ${name(part.gate.target)}`
    if (part.kind === 'meter') return `Measurement of ${name(part.index)}`
    return `${shortLabel(part.gate)} gate on ${name(part.gate.on)}`
  }
  const said = gates.map((g, i) => `${i + 1}: ${describe(g.kind === 'CNOT' ? { kind: 'cnot', gate: g } : { kind: 'gate', gate: g })}`).join('; ')
  return (
    <div className="qpc-circuit" role={clickable ? 'group' : 'img'} aria-label={`${label}: ${n} wires${gates.length ? `, ${said}` : ', no gates'}${meters.length ? ', then measured' : ''}`}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ maxWidth: width }}>
        {Array.from({ length: n }, (_, q) => (
          <Part key={`w${q}`} part={{ kind: 'wire', index: q }} x={0} y={wireY(q) - 10} w={width} h={20}>
            <text className="qpc-circuit-name" x={LEFT - 10} y={wireY(q) + 4} textAnchor="end">{name(q)}</text>
            <line className="qpc-circuit-wire" x1={LEFT} y1={wireY(q)} x2={width - 8} y2={wireY(q)} />
          </Part>
        ))}
        {gates.map((g, i) => {
          const x = colX(i)
          const dimmed = cursor !== null && i >= cursor
          if (g.kind === 'CNOT') {
            const cy = wireY(g.control)
            const ty = wireY(g.target)
            return (
              <Part key={`g${i}`} part={{ kind: 'cnot', index: i, gate: g }} x={x - 16} y={Math.min(cy, ty) - 16} w={32} h={Math.abs(ty - cy) + 32}>
                <g className={`qpc-circuit-cnot${dimmed ? ' is-dim' : ''}`}>
                  <line x1={x} y1={cy} x2={x} y2={ty} />
                  <circle className="qpc-circuit-dot" cx={x} cy={cy} r="6" />
                  <circle className="qpc-circuit-plus" cx={x} cy={ty} r="10" />
                  <line x1={x - 10} y1={ty} x2={x + 10} y2={ty} />
                  <line x1={x} y1={ty - 10} x2={x} y2={ty + 10} />
                </g>
              </Part>
            )
          }
          const y = wireY(g.on ?? 0)
          return (
            <Part key={`g${i}`} part={{ kind: 'gate', index: i, gate: g }} x={x - BOX / 2} y={y - BOX / 2} w={BOX} h={BOX}>
              <g className={`qpc-circuit-gate${dimmed ? ' is-dim' : ''}`}>
                <rect x={x - BOX / 2} y={y - BOX / 2} width={BOX} height={BOX} rx="5" />
                <text x={x} y={y + 5} textAnchor="middle">{shortLabel(g)}</text>
              </g>
            </Part>
          )
        })}
        {meters.map((q) => {
          const x = colX(gates.length)
          const y = wireY(q)
          return (
            <Part key={`m${q}`} part={{ kind: 'meter', index: q }} x={x - BOX / 2} y={y - BOX / 2} w={BOX} h={BOX}>
              <g className="qpc-circuit-meter">
                <rect x={x - BOX / 2} y={y - BOX / 2} width={BOX} height={BOX} rx="5" />
                <path d={`M ${x - 9} ${y + 6} A 10 10 0 0 1 ${x + 9} ${y + 6}`} />
                <line x1={x} y1={y + 6} x2={x + 7} y2={y - 5} />
              </g>
            </Part>
          )
        })}
      </svg>
    </div>
  )
}
