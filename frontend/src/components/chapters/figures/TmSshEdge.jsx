import { useMemo, useState } from 'react'
import { sshOpenSpectrum, sshEdgeEnergies, sshEdgeProfile, SSH_N } from '../../../lib/materials/topology.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num, sci } from './nlShared.js'

/**
 * Fig. - Edge states of the open chain.
 *
 * Left: the 20 energies of an open SSH chain of 10 cells, w = 1, in order.
 * Right: the probability on each site of the state closest to zero energy
 * from above. For v = 0.5 two energies sit at almost zero and that state
 * lives on the two end sites; for v = 1.5 every state is a bulk state and the
 * profile is spread over the whole chain.
 */

const VS = [0.5, 1.5]
const tick = (t) => (t < 0 ? `−${-t}` : String(t))

export default function TmSshEdge() {
  const [v, setV] = useState(0.5)
  const { E, prof, low } = useMemo(() => ({
    E: sshOpenSpectrum(SSH_N, v, 1),
    prof: sshEdgeProfile(SSH_N, v, 1),
    low: sshEdgeEnergies(SSH_N, v, 1)[0],
  }), [v])
  const L = scales({ W: 300, H: 160, padL: 24, padR: 160, padT: 10, padB: 28, x0: 0, x1: 19, y0: -2.2, y1: 2.2 })
  const R = scales({ W: 300, H: 160, padL: 168, padR: 8, padT: 10, padB: 28, x0: -0.5, x1: 19.5, y0: 0, y1: 0.4 })
  const bw = (R.right - R.left) / 22
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Intracell hopping" options={VS.map((x) => ({ value: x, label: `v = ${x}, w = 1` }))} value={v} onChange={setV} />
      </div>
      <svg viewBox="0 0 300 160" style={svgStyle(21)} role="img" aria-label={`Open SSH chain, v = ${v}: smallest energy ${sci(low, 2)}.`}>
        <Axes s={L} xTicks={[0, 19]} fmtX={(t) => String(t + 1)} yTicks={[-2, 0, 2]} fmtY={tick} xLabel="state" yLabel="E" y0Line={0} />
        {E.map((e, i) => (
          <circle key={i} cx={L.sx(i)} cy={L.sy(e)} r={Math.abs(e) < 0.01 ? 3.2 : 2}
            fill={Math.abs(e) < 0.01 ? 'var(--ch-accent, var(--accent))' : 'var(--text-secondary)'} />
        ))}
        <Axes s={R} xTicks={[0, 19]} fmtX={(t) => String(t + 1)} yTicks={[0, 0.4]} xLabel="site" yLabel="|ψ|²" />
        {prof.map((p, i) => (
          <rect key={i} x={R.sx(i) - bw / 2} y={R.sy(p)} width={bw} height={R.bottom - R.sy(p)} fill="var(--ch-accent, var(--accent))" fillOpacity="0.7" />
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Smallest |E|: <b>{sci(low, 2)}</b></span>
        <span>Weight on site 1: <b>{num(prof[0], 3)}</b></span>
      </p>
    </div>
  )
}
