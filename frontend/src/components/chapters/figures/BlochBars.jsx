/**
 * A Bloch vector drawn as three signed bars, with an optional ghost to
 * compare against.
 *
 * Chapter 8's recurring question is "is this the same state as that one", and
 * a projected sphere answers it badly: two arrows drawn on one circle are hard
 * to compare when they differ mostly in y, and a flat circle cannot show y at
 * all. Three signed bars are exact, they read at a glance, and a ghost outline
 * behind each one turns "compare these two states" into "do the bars line up".
 *
 * The states here genuinely use all three axes, which is the point. A
 * teleportation figure that only ever moved states around the x-z plane would
 * hide the fact that the protocol carries phase as faithfully as amplitude.
 */

const AXES = ['x', 'y', 'z']

export default function BlochBars({ vector, ghost = null, label, note }) {
  return (
    <div className="fig-bl">
      {label && <p className="fig8-label">{label}</p>}
      <div className="fig-bl-rows">
        {AXES.map((axis) => {
          const v = vector[axis]
          const g = ghost ? ghost[axis] : null
          return (
            <div className="fig-bl-row" key={axis}>
              <span className="fig-bl-axis">{axis}</span>
              <span className="fig-bl-track">
                <span className="fig-bl-zero" />
                {g !== null && (
                  <span
                    className="fig-bl-ghost"
                    style={{
                      left: `${50 + Math.min(0, g) * 50}%`,
                      width: `${Math.abs(g) * 50}%`,
                    }}
                  />
                )}
                <span
                  className={`fig-bl-fill${v < -0.001 ? ' is-neg' : ''}`}
                  style={{
                    left: `${50 + Math.min(0, v) * 50}%`,
                    width: `${Math.abs(v) * 50}%`,
                  }}
                />
              </span>
              <span className="fig-bl-val">{v.toFixed(2)}</span>
            </div>
          )
        })}
      </div>
      {note && <p className="fig8-note">{note}</p>}
    </div>
  )
}
