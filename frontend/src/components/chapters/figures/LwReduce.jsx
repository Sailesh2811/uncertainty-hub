import { useState } from 'react'
import { gaussReduce, BAD_BASIS, norm, lllGuarantee, lllTypical, sieveLog2 } from '../../../lib/pqc/lattice.js'
import OsSlider from './OsSlider.jsx'
import LwPlane from './LwPlane.jsx'
import { plane, num, vec } from './lwShared.js'

/**
 * Fig. - reduction, by hand in 2D and by the numbers in high dimension.
 *
 * Top: Lagrange-Gauss reduction of the bad basis, one step at a time. Each
 * step subtracts the nearest whole multiple m of the shorter vector from the
 * longer one. Three steps reach the good basis.
 *
 * Bottom: in dimension d, LLL only promises a first vector 2^((d − 1)/2)
 * times the shortest, in practice about 1.0219^d, and the best sieves cost
 * about 2^(0.292 d) classically and 2^(0.265 d) on a quantum computer.
 * Those three are quoted results, not computed here.
 */

const p = plane()
const run = gaussReduce(BAD_BASIS)

/** The basis after `k` steps, shorter vector first. */
function basisAt(k) {
  let u = BAD_BASIS[0]
  let v = BAD_BASIS[1]
  if (norm(u) > norm(v)) [u, v] = [v, u]
  for (let i = 0; i < k; i += 1) {
    const w = run.steps[i].after
    if (i === run.steps.length - 1) return [u, w]
    v = u
    u = w
  }
  return [u, v]
}

const exponent = (x) => Math.floor(Math.log10(x))

export default function LwReduce() {
  const [k, setK] = useState(0)
  const [d, setD] = useState(500)
  const B = basisAt(k)
  const step = k > 0 ? run.steps[k - 1] : null
  const g = lllGuarantee(d)
  const typ = lllTypical(d)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Gauss step" value={k} min={0} max={run.steps.length} step={1} onChange={setK} aria="Reduction step" />
      </div>
      <LwPlane p={p} B={B} label={`After ${k} steps the basis is ${vec(B[0])} and ${vec(B[1])}.`} />
      <p className="fig-dm-readout">
        <span>Basis: <b>{vec(B[0])}</b>, <b>{vec(B[1])}</b></span>
        <span>Lengths: {num(norm(B[0]))} and {num(norm(B[1]))}</span>
        <span>{step ? <>Step {k}: subtract {num(step.m, 0)} × the shorter vector, {vec(step.before)} becomes {vec(step.after)}</> : 'The bad basis, before any step'}</span>
      </p>
      <div className="fig-dm-controls">
        <OsSlider label="Dimension d" value={d} min={2} max={800} step={2} onChange={setD} aria="Lattice dimension" />
      </div>
      <p className="fig-dm-readout" data-fact="high-d">
        <span>LLL promises at most <b>{g < 1e6 ? num(g, 1) : <>about 10<sup>{exponent(g)}</sup></>}</b> times the shortest</span>
        <span>In practice about <b>{typ < 1e6 ? Math.round(typ).toLocaleString('en-US') : <>10<sup>{exponent(typ)}</sup></>}</b> times</span>
        <span>Sieving: about 2<sup>{num(sieveLog2(d), 0)}</sup> steps, quantum 2<sup>{num(sieveLog2(d, true), 0)}</sup></span>
      </p>
    </div>
  )
}
