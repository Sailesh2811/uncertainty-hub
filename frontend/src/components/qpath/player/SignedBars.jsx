// A row of signed bars drawn from a shared zero line: up is plus, down is
// minus. Chapter 3 draws the pieces an H gate sends to each answer; chapters
// 4 and 5 draw the four amplitudes of two qubits; BarsN draws up to sixteen.
// Each bar may carry a `tone` ('zero' or 'one', the two shadow colours) or
// none (ink), a `chance` printed under it, `measured` (the one answer, in
// --signal) or `marked` (an oracle's mark, a dashed outline, because a sign
// is invisible and the outline is the only way to point at it). `mean`
// draws the average line the diffusion step reflects about. Values are in
// [-1, 1].

const H = 120
const HALF = H / 2

export default function SignedBars({ items, label = 'Amplitudes', showChance = true, maxHeight = HALF, mean = null }) {
  const wide = items.length > 8
  const said = items.map((it) => `${it.key} ${it.value.toFixed(2)}`).join(', ')
  return (
    <div className={`qpc-bars${wide ? ' is-wide' : ''}`} role="img" aria-label={`${label}: ${said}${mean !== null ? `, average ${mean.toFixed(2)}` : ''}`}>
      <div className="qpc-bars-plot" style={{ height: H }}>
        <span className="qpc-bars-zero" aria-hidden="true" />
        {mean !== null && (
          <span className="qpc-bars-mean" aria-hidden="true" style={{ top: HALF - Math.max(-1, Math.min(1, mean)) * maxHeight }} />
        )}
        {items.map((it) => {
          const h = Math.min(1, Math.abs(it.value)) * maxHeight
          const up = it.value >= 0
          return (
            <span key={it.key} className={`qpc-bars-col${it.dim ? ' is-dim' : ''}`}>
              <span
                className={`qpc-bars-bar${it.tone ? ` is-${it.tone}` : ''}${it.measured ? ' is-measured' : ''}${it.marked ? ' is-marked' : ''}`}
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
            {!wide && <span className="qpc-bars-value">{it.value >= 0 ? '+' : '−'}{Math.abs(it.value).toFixed(2)}</span>}
            {showChance && <span className="qpc-bars-chance">{Math.round(it.value * it.value * 100)}%</span>}
          </span>
        ))}
      </div>
    </div>
  )
}
