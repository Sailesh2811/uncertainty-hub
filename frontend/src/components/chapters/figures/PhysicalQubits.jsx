import { useReducedMotion, useVisibleClock } from '../useChapterMotion.js'

/**
 * Fig. — three things that are actually qubits.
 *
 * A qubit is not a kind of mathematics that needs hardware to run on; it is
 * any physical system with two cleanly separated states you can prepare,
 * nudge, and read. The three here are the ones people really build with, and
 * they are drawn together because the whole argument of the part is that they
 * are the *same* object: the mathematics that follows does not care which one
 * you picked.
 *
 * Each panel animates the one degree of freedom that carries the state, and
 * each holds a still, meaningful pose when motion is reduced.
 */
export default function PhysicalQubits() {
  const reduced = useReducedMotion()
  const [ref, t] = useVisibleClock({ paused: reduced })

  // Frozen at a quarter turn rather than at zero: the still frame should show
  // a spin tilted off the axis and a polarizer at a diagonal, which is what
  // the panels are about. At zero every one of them looks like a definite bit.
  const phase = reduced ? Math.PI / 4 : t * 1.4

  return (
    <div className="fig-hw" ref={ref}>
      {/* ── a. Superconducting circuit ── */}
      <div className="fig-hw-panel">
        <p className="fig-hw-label"><span>a</span> Superconducting circuit</p>
        <svg viewBox="0 0 200 150" role="img" aria-label="An anharmonic energy ladder; only the lowest two levels are used">
          <path className="fig-hw-well" d="M 24 22 C 60 150, 140 150, 176 22" />
          {/* The rungs get closer together going up — that anharmonicity is
              precisely why the bottom two can be addressed without touching
              the third, and so why this counts as a qubit at all. */}
          <g className="fig-hw-rungs">
            <line x1="52" y1="112" x2="148" y2="112" className="is-used" />
            <line x1="42" y1="80" x2="158" y2="80" className="is-used" />
            <line x1="34" y1="56" x2="166" y2="56" />
            <line x1="29" y1="39" x2="171" y2="39" />
          </g>
          <text className="fig-hw-ket" x="156" y="117">|0⟩</text>
          <text className="fig-hw-ket" x="166" y="85">|1⟩</text>
          <text className="fig-hw-aside" x="100" y="140">only the lowest two are used</text>

          {/* Occupation sloshing between the two used rungs. */}
          <circle
            className="fig-hw-pop"
            cx="100"
            cy={112 - 32 * (0.5 - 0.5 * Math.cos(phase))}
            r="6"
          />
        </svg>
      </div>

      {/* ── b. Electron spin ── */}
      <div className="fig-hw-panel">
        <p className="fig-hw-label"><span>b</span> Electron spin</p>
        <svg viewBox="0 0 200 150" role="img" aria-label="An electron spin precessing about a magnetic field">
          <line className="fig-hw-axis" x1="100" y1="20" x2="100" y2="130" />
          <text className="fig-hw-aside" x="108" y="26">B</text>

          <ellipse className="fig-hw-cone" cx="100" cy="52" rx="34" ry="11" />
          {(() => {
            // Precession: the tip runs a circle about the field axis, which is
            // the physical motion the Bloch sphere later abstracts.
            const x = 100 + 34 * Math.cos(phase)
            const y = 52 + 11 * Math.sin(phase)
            return (
              <>
                <line className="fig-hw-spin" x1="100" y1="105" x2={x} y2={y} />
                <circle className="fig-hw-pop" cx={x} cy={y} r="5" />
              </>
            )
          })()}
          <circle className="fig-hw-pivot" cx="100" cy="105" r="4" />
          <text className="fig-hw-ket is-centred" x="100" y="140">up / down</text>
        </svg>
      </div>

      {/* ── c. Photon polarization ── */}
      <div className="fig-hw-panel">
        <p className="fig-hw-label"><span>c</span> Photon polarization</p>
        <svg viewBox="0 0 200 150" role="img" aria-label="A photon's polarization angle rotating between horizontal and vertical">
          <rect className="fig-hw-filter" x="66" y="36" width="68" height="78" rx="4" />
          {(() => {
            const angle = phase * 0.6
            const dx = 30 * Math.cos(angle)
            const dy = 30 * Math.sin(angle)
            return (
              <line
                className="fig-hw-pol"
                x1={100 - dx}
                y1={75 - dy}
                x2={100 + dx}
                y2={75 + dy}
              />
            )
          })()}
          <line className="fig-hw-ray" x1="8" y1="75" x2="62" y2="75" />
          <line className="fig-hw-ray" x1="138" y1="75" x2="192" y2="75" />
          <text className="fig-hw-ket is-centred is-small" x="100" y="140">horizontal / vertical</text>
        </svg>
      </div>
    </div>
  )
}
