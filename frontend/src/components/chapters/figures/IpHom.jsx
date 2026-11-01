import { useState } from 'react'
import { coincidence, overlap } from '../../../lib/qm/identicalParticles.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle, signed } from './deShared.js'

/**
 * Fig. - the Hong-Ou-Mandel dip.
 *
 * One photon enters each input of a 50:50 beam splitter. The curve is the
 * chance of a coincidence (one photon at each output) against the delay τ
 * between them, in units of τc, for Gaussian wavepackets: (1 − M)/2 with
 * M = exp(−(τ/τc)²)cos²θ. The flat line at ½ is distinguishable particles;
 * the dashed curve is fermions, (1 + M)/2.
 */

const W = 280
const H = 160
const s = scales({ W, H, x0: -3, x1: 3, y0: 0, y1: 1 })

export default function IpHom() {
  const [tau, setTau] = useState(0)
  const [theta, setTheta] = useState(0)
  const M = overlap({ tau, thetaDeg: theta })
  const pb = coincidence({ M, kind: 'boson' })
  const pf = coincidence({ M, kind: 'fermion' })
  const curve = (kind) => (x) => coincidence({ M: overlap({ tau: x, thetaDeg: theta }), kind })

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>τ/τc</span>
          <input type="range" min="-3" max="3" step="0.1" value={tau} onChange={(e) => setTau(Number(e.target.value))}
            aria-label="Delay tau in units of tau c" aria-valuetext={tau.toFixed(1)} />
          <b>{signed(tau, 1)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>θ</span>
          <input type="range" min="0" max="90" step="5" value={theta} onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="Angle theta between the polarisations in degrees" aria-valuetext={`${theta} degrees`} />
          <b>{theta}°</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Coincidence probability against delay. At delay ${tau.toFixed(1)} and polarisation angle ${theta} degrees, photons give ${pb.toFixed(3)} and fermions ${pf.toFixed(3)}.`}>
        <Axes s={s} xTicks={[-3, -2, -1, 0, 1, 2, 3]} yTicks={[0, 0.5, 1]} xLabel="τ/τc" yLabel="coincidence" fmtX={(t) => signed(t)} />
        <line x1={s.left} y1={s.sy(0.5)} x2={s.right} y2={s.sy(0.5)} stroke="var(--text-muted)" strokeDasharray="2 3" />
        <path d={path(curve('fermion'), -3, 3, s.sx, s.sy, 160)} fill="none" stroke="var(--text-primary)" strokeWidth="1.5" strokeDasharray="5 3" />
        <path d={path(curve('boson'), -3, 3, s.sx, s.sy, 160)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={s.sx(tau)} cy={s.sy(pb)} r="4" fill="var(--ch-accent)" />
        <text x={s.sx(-2.9)} y={s.sy(0.55)} fontSize="8" fill="var(--text-muted)">distinguishable</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Overlap M: <b>{M.toFixed(3)}</b></span>
        <span>Photons: <b>{pb.toFixed(3)}</b></span>
        <span>Fermions: <b>{pf.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Delay ${tau.toFixed(1)}, angle ${theta} degrees: overlap ${M.toFixed(3)}, photon coincidences ${pb.toFixed(3)}.`} />
    </div>
  )
}
