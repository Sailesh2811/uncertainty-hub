import { useMemo } from 'react'
import { toyDataset, quantumKernel, classicalKernel, gramMatrix, kernelAlignment } from './qmlSurvey.js'

/**
 * Fig. — kernel-target alignment, the cheap check run before any training
 * happens at all: how much a kernel's own geometry already agrees with the
 * labels it will be asked to predict.
 *
 * Computed on the same Gram matrices the kernel figure builds, so the two
 * figures are two readings of one dataset rather than two different claims.
 * A high score here is necessary for a kernel to be worth training with; it
 * is not sufficient for the trained model to generalize to data it has not
 * seen, which is why the chapter's prose is careful to call this a proxy
 * and not a guarantee.
 */

const W = 300
const H = 130
const BAR_W = 70

export default function QmlAlignmentChart() {
  const { xs, labels } = useMemo(() => toyDataset(), [])
  const alignQ = useMemo(() => kernelAlignment(gramMatrix(quantumKernel, xs), labels), [xs, labels])
  const alignC = useMemo(() => kernelAlignment(gramMatrix((a, b) => classicalKernel(a, b, 1), xs), labels), [xs, labels])

  const yPix = (v) => H - 24 - v * (H - 44)
  const bars = [
    { label: 'Quantum feature map', value: alignQ, cls: 'is-q', x: 60 },
    { label: 'Classical RBF', value: alignC, cls: 'is-c', x: 170 },
  ]

  return (
    <div className="fig12-panel fig-qml-align">
      <svg className="fig-qml-align-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Kernel-target alignment for the quantum feature map and the classical RBF kernel, on the same toy dataset">
        <line className="fig12-axis is-faint" x1={20} y1={H - 24} x2={W - 10} y2={H - 24} />
        {[0.25, 0.5, 0.75, 1].map((v) => (
          <line key={v} className="fig12-axis is-faint" x1={20} y1={yPix(v)} x2={W - 10} y2={yPix(v)} />
        ))}
        {bars.map((b) => (
          <g key={b.label}>
            <rect
              className={`fig-qml-align-bar ${b.cls}`}
              x={b.x} y={yPix(b.value)}
              width={BAR_W} height={Math.max(0, (H - 24) - yPix(b.value))}
            />
            <text className="fig12-axis-label" x={b.x + BAR_W / 2} y={H - 8} textAnchor="middle">{b.label}</text>
            <text className="fig12-axis-label" x={b.x + BAR_W / 2} y={yPix(b.value) - 6} textAnchor="middle">{b.value.toFixed(2)}</text>
          </g>
        ))}
      </svg>

      <p className="fig12-label">
        Kernel-target alignment, 0 to 1, for both kernels on the same eight-plus-eight toy dataset the kernel figure builds.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Quantum feature map</dt>
          <dd className="is-bad">{alignQ.toFixed(3)}</dd>
        </div>
        <div>
          <dt>Classical RBF</dt>
          <dd className="is-key">{alignC.toFixed(3)}</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-warn">
        On this dataset, the classical kernel's geometry already agrees with
        the labels far more than the quantum feature map's does. A low
        alignment score is a warning worth checking before spending any
        training budget on a kernel, not after.
      </p>

      <p className="fig12-note">
        A high alignment score is necessary for a kernel to be worth
        training, not sufficient for it to generalize: it is computed from
        the training labels alone, so a kernel expressive enough to fit
        noise in those labels can score well here and still fail on new
        data. The Provable QML studio's discrete-log dataset is the case
        built the other way around: a quantum feature map whose alignment
        with the true concept is high by construction, and a classical
        kernel whose alignment with it is not.
      </p>
    </div>
  )
}
