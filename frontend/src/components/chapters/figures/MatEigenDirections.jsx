import { useState } from 'react'
import { SYM, Z, X, H, SHEAR, rotation, applyReal, eigen, fmt, fmtC } from '../../../lib/toolkit/matricesAndOperators.js'
import MatPlane from './MatPlane.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - eigenvectors are the directions a matrix only stretches.
 *
 * Turn the arrow v and watch Av. Most of the time Av points somewhere new.
 * Along the dashed lines (the real eigenvectors) Av lies on the same line as
 * v, and the readout gives the stretch λ. A turn by 90° has no such line:
 * its eigenvalues are i and −i, which no real arrow can show.
 */

const MATS = {
  'Rows (2, 1), (1, 2)': SYM,
  Z,
  X,
  H,
  Shear: SHEAR,
  'Turn 90°': rotation(90),
}

export default function MatEigenDirections() {
  const [m, setM] = useState('Rows (2, 1), (1, 2)')
  const [theta, setTheta] = useState(20)
  const A = MATS[m]
  const t = (theta * Math.PI) / 180
  const v = [Math.cos(t), Math.sin(t)]
  const out = applyReal(A, v)
  const cross = v[0] * out[1] - v[1] * out[0]
  const along = Math.abs(cross) < 1e-6
  const lambda = v[0] * out[0] + v[1] * out[1]
  const { pairs } = eigen(A)
  const realDirs = pairs.filter((p) => Math.abs(p.value.im) < 1e-9).map((p) => [p.vector[0].re, p.vector[1].re])
  // Two directions are the same line when one vector is ± the other; a
  // shear reports its one direction twice.
  const twoDirs = realDirs.length === 2 && Math.abs(realDirs[0][0] * realDirs[1][1] - realDirs[0][1] * realDirs[1][0]) > 1e-6
  const values = pairs.map((p) => fmtC(p.value)).join(' and ')
  const verdict = along ? `Av = ${fmt(lambda)} v: v is an eigenvector, eigenvalue ${fmt(lambda)}.` : 'Av points along a different line: v is not an eigenvector.'
  const scale = Math.max(1, ...[0, 45, 90, 135].map((d) => Math.hypot(...applyReal(A, [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)]))))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Matrix">
          {Object.keys(MATS).map((k) => (
            <button key={k} type="button" className={`fig-dm-chip${m === k ? ' is-on' : ''}`} aria-pressed={m === k} onClick={() => setM(k)}>{k}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>Arrow angle θ</span>
          <input type="range" min="0" max="179.5" step="0.5" value={theta} onChange={(e) => setTheta(Number(e.target.value))}
            aria-label="Arrow angle theta" aria-valuetext={`${theta} degrees`} />
          <b>{theta}°</b>
        </label>
      </div>
      <MatPlane
        unit={95 / scale}
        lines={realDirs}
        arrows={[
          { to: v, color: 'var(--text-secondary)', name: 'v' },
          { to: out, color: 'var(--ch-accent)', name: 'Av' },
        ]}
        label={`${m} acting on the arrow at ${theta} degrees. ${verdict}`}
      />
      <p className="fig-dm-readout">
        <span>Eigenvalues: <b>{values}</b></span>
        <span>{realDirs.length ? `Dashed: ${twoDirs ? 'two real eigen-directions' : 'one real eigen-direction'}` : 'No real eigen-direction'}</span>
      </p>
      <p className="fig-dm-note">{verdict}</p>
      <SettledReadout text={verdict} />
    </div>
  )
}
