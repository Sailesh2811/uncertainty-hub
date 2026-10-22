import { useState } from 'react'
import { RotateCcw, Wand2 } from 'lucide-react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { DATA_QUBITS, STABILISERS } from '../chapters/figures/surfaceCode.js'
import {
  N,
  PAULI_CYCLE,
  decode,
  decodeCensus,
  firedChecks,
  weightOf,
} from '../../lib/quantum/surfaceD3.js'

// The distance 3 rotated surface code, on the chapter's own lattice
// (figures/surfaceCode.js): nine data qubits, four X-type and four Z-type
// checks, two of each on the boundary with weight 2.
//
// Click a data qubit to cycle its error through I, X, Z and Y. The checks
// that anticommute with the error light up. Decode applies the lowest-weight
// correction for that syndrome, read from a lookup table built by trying all
// 512 flip patterns on each side (lib/quantum/surfaceD3.js), and then says
// whether what is left over is harmless or a logical error.
//
// The previous lab had four weight-4 checks of one type and no boundaries,
// which is a different code from the one the chapter draws.

const SINGLE = decodeCensus(1, ['X', 'Z', 'Y'])
const DOUBLE_X = decodeCensus(2, ['X'])

const byId = Object.fromEntries(DATA_QUBITS.map((q) => [q.id, q]))

/** A check's face: a square for a bulk check, a triangle for a boundary one. */
function facePoints(check) {
  if (!check.boundary) {
    const [tl, tr, bl, br] = check.qubits.map((q) => byId[q])
    return [tl, tr, br, bl].map((p) => `${p.x},${p.y}`).join(' ')
  }
  const [a, b] = check.qubits.map((q) => byId[q])
  return `${a.x},${a.y} ${b.x},${b.y} ${check.x},${check.y}`
}

const emptyErrors = () => new Array(N).fill('I')

const describe = (paulis) => {
  const parts = paulis.map((p, q) => (p === 'I' ? null : `${p} on q${q}`)).filter(Boolean)
  return parts.length ? parts.join(', ') : 'none'
}

export default function SurfaceCodeLab({ lesson }) {
  const [errors, setErrors] = useState(emptyErrors)
  const [decoded, setDecoded] = useState(false)

  const fired = firedChecks(errors)
  const result = decode(errors)
  const weight = weightOf(errors)

  const cycle = (q) => {
    setErrors((prev) => {
      const next = [...prev]
      next[q] = PAULI_CYCLE[(PAULI_CYCLE.indexOf(prev[q]) + 1) % PAULI_CYCLE.length]
      return next
    })
    setDecoded(false)
  }

  const clear = () => {
    setErrors(emptyErrors())
    setDecoded(false)
  }

  const verdict = !decoded
    ? null
    : weight === 0
      ? 'Nothing to correct: every check reads 0.'
      : result.logical
        ? `Logical ${result.verdict} error. The correction cleared every check, but error and correction together form a string across the patch, which flips the encoded qubit without any check noticing.`
        : 'Corrected. Error and correction together are a product of stabilisers, which does nothing to the encoded qubit.'

  return (
    <div className="surface-lab">
      <div className="section-heading">
        <p className="section-eyebrow">Surface code lab</p>
        <h3 className="section-title">Plant errors on a distance 3 patch, then decode</h3>
        <p className="section-subtitle text-sm md:text-base">
          A check lights when it anticommutes with the error: a Z-type check sees X and Y, an X-type check sees Z
          and Y. Decode picks the fewest flips that would light the same checks, and then the lab says whether
          that guess was right.
        </p>
      </div>

      <GuidedExperiments experiments={lesson?.guided_experiments} />

      <div className="surface-lab-body">
        <div className="surface-lab-board">
          <svg
            className="surface-lab-svg"
            viewBox="0 0 240 240"
            role="group"
            aria-label="Distance 3 rotated surface code. Each data qubit is a button that cycles its error through I, X, Z and Y."
          >
            {STABILISERS.map((s) => (
              <polygon
                key={s.id}
                points={facePoints(s)}
                className={`surface-lab-face is-${s.type.toLowerCase()}${fired.has(s.id) ? ' is-fired' : ''}`}
                aria-hidden="true"
              />
            ))}
            {DATA_QUBITS.map((dq) => {
              const p = errors[dq.id]
              const fix = decoded ? result.correction[dq.id] : 'I'
              return (
                <g
                  key={dq.id}
                  className="surface-lab-qubit"
                  role="button"
                  tabIndex={0}
                  aria-label={`Data qubit ${dq.id}: ${p === 'I' ? 'no error' : `${p} error`}${fix !== 'I' ? `, decoder applies ${fix}` : ''}`}
                  onClick={() => cycle(dq.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      cycle(dq.id)
                    }
                  }}
                >
                  {fix !== 'I' && <circle cx={dq.x} cy={dq.y} r="19" className="surface-lab-fix" />}
                  <circle cx={dq.x} cy={dq.y} r="14" className={`surface-lab-data${p !== 'I' ? ' is-error' : ''}`} />
                  <text x={dq.x} y={dq.y + 4} className="surface-lab-data-label">{p === 'I' ? dq.id : p}</text>
                  {fix !== 'I' && <text x={dq.x + 15} y={dq.y - 13} className="surface-lab-fix-label">{fix}</text>}
                </g>
              )
            })}
          </svg>
          <ul className="surface-lab-legend">
            <li><span className="surface-lab-swatch is-x" aria-hidden="true" /> X-type check</li>
            <li><span className="surface-lab-swatch is-z" aria-hidden="true" /> Z-type check</li>
            <li><span className="surface-lab-swatch is-fired" aria-hidden="true" /> Check fired</li>
            <li><span className="surface-lab-swatch is-fix" aria-hidden="true" /> Decoder correction</li>
          </ul>
          <div className="surface-lab-actions">
            <button type="button" className="btn-primary btn-sm" onClick={() => setDecoded(true)} disabled={decoded}>
              <Wand2 size={14} aria-hidden="true" /> Decode
            </button>
            <button type="button" className="btn-secondary btn-sm" onClick={clear}>
              <RotateCcw size={14} aria-hidden="true" /> Clear
            </button>
          </div>
        </div>

        <div className="surface-lab-readout" role="status">
          <dl>
            <div>
              <dt>Error</dt>
              <dd>{describe(errors)} (weight {weight})</dd>
            </div>
            <div>
              <dt>Checks fired</dt>
              <dd>
                {fired.size === 0
                  ? 'none'
                  : STABILISERS.filter((s) => fired.has(s.id)).map((s) => `${s.type}{${s.qubits.join(',')}}`).join(', ')}
              </dd>
            </div>
            {decoded && (
              <>
                <div>
                  <dt>Correction</dt>
                  <dd>{describe(result.correction)}</dd>
                </div>
                <div>
                  <dt>Left over</dt>
                  <dd>{describe(result.residual)}</dd>
                </div>
              </>
            )}
          </dl>
          {verdict && (
            <p className={`surface-lab-verdict${result.logical ? ' is-bad' : ' is-good'}`}>{verdict}</p>
          )}
          <p className="surface-lab-note">
            By exhaustive check: all {SINGLE.total} single-qubit errors decode correctly. Of the {DOUBLE_X.total} ways
            to put X on two qubits, {DOUBLE_X.ok} decode correctly and {DOUBLE_X.total - DOUBLE_X.ok} become a
            logical error, because distance 3 only promises to fix (3 - 1)/2 = 1 error.
          </p>
        </div>
      </div>

      <SettledReadout
        text={`Error ${describe(errors)}. ${fired.size} check${fired.size === 1 ? '' : 's'} fired.${verdict ? ` ${verdict}` : ''}`}
      />
    </div>
  )
}
