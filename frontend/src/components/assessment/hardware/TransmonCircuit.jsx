/**
 * TransmonCircuit — the standard lumped-element diagram a transmon is
 * usually introduced with: a capacitor and a Josephson junction in
 * parallel across the same two nodes, weakly coupled to a readout
 * resonator. Static and non-interactive on purpose — this is the reference
 * drawing a learner matches the *layout* parts in TransmonFigure.jsx
 * against, not a second thing to score. Line-art only, no fills, the way a
 * real circuit schematic is drawn.
 */
export default function TransmonCircuit() {
  return (
    <svg
      className="qr-hardware-circuit"
      viewBox="0 0 220 150"
      role="img"
      aria-label="Equivalent circuit: a capacitor and a Josephson junction in parallel, coupled to a readout resonator"
    >
      {/* Top and bottom rails — the two nodes the capacitor and junction share */}
      <line className="qc-wire" x1="35" y1="25" x2="170" y2="25" />
      <line className="qc-wire" x1="35" y1="105" x2="170" y2="105" />

      {/* Capacitor: two parallel plates */}
      <line className="qc-wire" x1="65" y1="25" x2="65" y2="55" />
      <line className="qc-elem" x1="50" y1="55" x2="80" y2="55" />
      <line className="qc-elem" x1="50" y1="65" x2="80" y2="65" />
      <line className="qc-wire" x1="65" y1="65" x2="65" y2="105" />
      <text className="qc-label" x="65" y="45">C</text>

      {/* Josephson junction: the crossed-box symbol */}
      <line className="qc-wire" x1="135" y1="25" x2="135" y2="48" />
      <rect className="qc-elem-box" x="118" y="48" width="34" height="34" />
      <line className="qc-elem" x1="118" y1="48" x2="152" y2="82" />
      <line className="qc-elem" x1="118" y1="82" x2="152" y2="48" />
      <line className="qc-wire" x1="135" y1="82" x2="135" y2="105" />
      <text className="qc-label" x="135" y="38">Jj</text>

      {/* Coupling capacitor to the readout resonator */}
      <line className="qc-wire" x1="170" y1="25" x2="188" y2="25" />
      <line className="qc-elem" x1="188" y1="14" x2="188" y2="36" />
      <line className="qc-elem" x1="196" y1="14" x2="196" y2="36" />
      <path className="qc-wire" d="M196,25 H206 V10 H216" fill="none" />
      <text className="qc-label qc-label--right" x="200" y="10">to readout</text>

      {/* Ground — a stub off the bottom rail, the second island's reference */}
      <line className="qc-wire" x1="35" y1="105" x2="35" y2="128" />
      <line className="qc-ground" x1="22" y1="128" x2="48" y2="128" />
      <line className="qc-ground" x1="26" y1="133" x2="44" y2="133" />
      <line className="qc-ground" x1="30" y1="138" x2="40" y2="138" />
    </svg>
  )
}
