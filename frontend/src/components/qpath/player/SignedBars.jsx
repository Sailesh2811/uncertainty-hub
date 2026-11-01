// A row of signed bars drawn from a shared zero line: up is plus, down is
// minus. Chapter 3 draws the pieces an H gate sends to each answer; chapters
// 4 and 5 draw the four amplitudes of two qubits. Each bar may carry a
// `tone` ('zero' or 'one', the two shadow colours) or none (ink), and a
// `chance` printed under it. Values are in [-1, 1].

const H = 120
const HALF = H / 2

export default function SignedBars({ items, label = 'Amplitudes', showChance = true, maxHeight = HALF }) {
  return (
    <div className="qpc-bars" role="img" aria-label={`${label}: ${items.map((it) => `${it.key} ${it.value.toFixed(2)}`).join(', ')}`}>
      <div className="qpc-bars-plot" style={{ height: H }}>
        <span className="qpc-bars-zero" aria-hidden="true" />
        {items.map((it) => {
          const h = Math.min(1, Math.abs(it.value)) * maxHeight
          const up = it.value >= 0
          return (
            <span key={it.key} className={`qpc-bars-col${it.dim ? ' is-dim' : ''}`}>
              <span
                className={`qpc-bars-bar${it.tone ? ` is-${it.tone}` : ''}${it.measured ? ' is-measured' : ''}`}
                style={{ height: h, [up ? 'bottom' : 'top']: HALF }}
              />
            </span>
          )
        })}
      </div>
      <div className="qpc-bars-labels" aria-hidden="true">
        {items.map((it) => (
          <span key={it.key} className="qpc-bars-col">
            <span className="qpc-bars-key">{it.label ?? it.key}</span>
            <span className="qpc-bars-value">{it.value >= 0 ? '+' : '−'}{Math.abs(it.value).toFixed(2)}</span>
            {showChance && <span className="qpc-bars-chance">{Math.round(it.value * it.value * 100)}%</span>}
          </span>
        ))}
      </div>
    </div>
  )
}
