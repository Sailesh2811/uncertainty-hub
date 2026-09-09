import { useMemo, useState } from 'react'
import {
  toyDataset, quantumKernel, classicalKernel, gramMatrix, classSeparation, kernelAlignment,
} from './qmlSurvey.js'

/**
 * Fig. — an actual Gram matrix, quantum and classical, on an ordinary toy
 * dataset built with no adversarial structure at all.
 *
 * Eight points near x = 0.2..0.6 (class one) and eight near x = 2.6..3.0
 * (class two), computed against the project's own statevector engine for the
 * quantum feature map and an ordinary RBF for the classical one. Both
 * separate the classes, and this figure's own numbers say the classical
 * kernel separates them more cleanly on this particular dataset: no
 * automatic quantum advantage here, and if anything the reverse. The
 * provable, robust separation this chapter cites lives on a dataset built
 * for that purpose, in the Provable QML research studio, not reproduced
 * here.
 */

const S = 176
const GAMMA = 1

export default function QmlKernelGram() {
  const [kernel, setKernel] = useState('quantum')

  const { xs, labels } = useMemo(() => toyDataset(), [])
  const Kq = useMemo(() => gramMatrix(quantumKernel, xs), [xs])
  const Kc = useMemo(() => gramMatrix((a, b) => classicalKernel(a, b, GAMMA), xs), [xs])
  const K = kernel === 'quantum' ? Kq : Kc
  const sep = kernel === 'quantum' ? classSeparation(Kq, labels) : classSeparation(Kc, labels)
  const align = kernel === 'quantum' ? kernelAlignment(Kq, labels) : kernelAlignment(Kc, labels)

  const n = K.length
  const cell = S / n
  const split = labels.findIndex((l) => l < 0)

  return (
    <div className="fig12-panel fig-qml-gram">
      <div className="fig12-chips" role="group" aria-label="Which kernel to display">
        <button type="button" className={`fig12-chip${kernel === 'quantum' ? ' is-active' : ''}`} onClick={() => setKernel('quantum')}>Quantum feature map</button>
        <button type="button" className={`fig12-chip${kernel === 'classical' ? ' is-active' : ''}`} onClick={() => setKernel('classical')}>Classical RBF</button>
      </div>

      <svg className="fig-qml-gram-svg" viewBox={`0 0 ${S + 2} ${S + 2}`} role="img" aria-label={`Gram matrix for the ${kernel} kernel, rows and columns ordered by class`}>
        {K.map((row, i) => row.map((v, j) => (
          <rect
            key={`${i}-${j}`}
            x={1 + j * cell} y={1 + i * cell}
            width={Math.ceil(cell)} height={Math.ceil(cell)}
            className={`fig-qml-gram-cell${kernel === 'quantum' ? ' is-q' : ' is-c'}`}
            opacity={Math.max(0, Math.min(1, v)) * 0.92 + 0.03}
          />
        )))}
        <line className="fig-qml-gram-split" x1={1 + split * cell} y1={1} x2={1 + split * cell} y2={1 + S} />
        <line className="fig-qml-gram-split" x1={1} y1={1 + split * cell} x2={1 + S} y2={1 + split * cell} />
        <rect x={1} y={1} width={S} height={S} className="fig-qml-gram-frame" />
      </svg>

      <p className="fig12-label">
        One cell per pair of points, rows and columns both ordered class one
        then class two. Brighter means a larger kernel value. A cleanly split
        square of bright and dark quadrants is what "the kernel separates the
        classes" looks like.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Mean kernel, same class</dt>
          <dd>{sep.within.toFixed(3)}</dd>
        </div>
        <div>
          <dt>Mean kernel, different class</dt>
          <dd className={kernel === 'quantum' ? 'is-bad' : 'is-key'}>{sep.between.toFixed(3)}</dd>
        </div>
        <div>
          <dt>Kernel-target alignment</dt>
          <dd className={align < 0.3 ? 'is-bad' : 'is-key'}>{align.toFixed(3)}</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${kernel === 'quantum' ? ' is-warn' : ' is-on'}`}>
        {kernel === 'quantum'
          ? 'The quantum feature map here separates the two classes, but its between-class kernel value stays well above zero: the two classes are not as cleanly apart in this feature space as they are in the raw input.'
          : 'The plain classical kernel separates the two classes almost completely on this dataset: same-class points score close to 1, different-class points score close to 0.'}
      </p>

      <p className="fig12-note">
        Nothing about this feature map was chosen to fail. It is an ordinary
        two-qubit encode-entangle-encode circuit, the kind a first attempt at
        a quantum kernel actually looks like, run on data with no special
        structure. The lesson is not that quantum kernels cannot separate
        classes; it is that doing so is not automatic just because the
        Hilbert space is larger. The Provable QML studio's discrete-log
        dataset is built so that a classical kernel provably cannot find the
        structure a quantum one can; this toy dataset was not.
      </p>
    </div>
  )
}
