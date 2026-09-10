import { useMemo, useState } from 'react'
import { qmlPlateauPoint, QML_PLATEAU_WIDTH, QML_PLATEAU_LAYER_STEPS } from './qmlSurvey.js'

/**
 * Fig. — the cost of the spectrum the encoding figure measured: gradient
 * variance against re-uploading depth, at fixed width.
 *
 * The same measurement the VQE and VQA chapters use (draw random
 * parameters, take one exact parameter-shift derivative, report the spread
 * across draws) run here on a circuit that re-encodes a fixed input at
 * every layer instead of a plain hardware-efficient block. `layers` is the
 * identical axis the encoding figure sweeps, so the two figures can be read
 * against each other directly: more layers buys a richer function of the
 * input there, and costs gradient variance here.
 */

const SAMPLE_COUNTS = [48, 100, 200]

const W = 340
const H = 150
const PAD_X = 34
const PAD_Y = 18
const R_TOP = 3.4
const R_BOTTOM = 0.4

const xPix = (i) => PAD_X + (i / (QML_PLATEAU_LAYER_STEPS.length - 1)) * (W - 2 * PAD_X)
const yPix = (r) => PAD_Y + (1 - (Math.min(r, R_TOP) - R_BOTTOM) / (R_TOP - R_BOTTOM)) * (H - 2 * PAD_Y)

export default function QmlPlateauDepth() {
  const [sampleIndex, setSampleIndex] = useState(2)
  const samples = SAMPLE_COUNTS[sampleIndex]

  const points = useMemo(
    () => QML_PLATEAU_LAYER_STEPS.map((layers) => {
      const p = qmlPlateauPoint(QML_PLATEAU_WIDTH, layers, { samples })
      return { layers, ratio: p.localVar / p.globalVar }
    }),
    [samples],
  )

  const first = points[0]
  const last = points[points.length - 1]
  const line = points.map((p, i) => `${xPix(i).toFixed(1)},${yPix(p.ratio).toFixed(1)}`).join(' ')

  return (
    <div className="fig12-panel fig-qml-depth">
      <div className="fig12-chips" role="group" aria-label="How many random circuits to sample">
        {SAMPLE_COUNTS.map((count, i) => (
          <button
            key={count}
            type="button"
            className={`fig12-chip${i === sampleIndex ? ' is-active' : ''}`}
            onClick={() => setSampleIndex(i)}
          >
            {count} samples
          </button>
        ))}
      </div>

      <svg className="fig-qml-depth-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Ratio of a local readout's gradient variance to a global readout's, against re-uploading depth at fixed width">
        <line className="fig12-axis is-faint" x1={PAD_X} y1={yPix(1)} x2={W - 8} y2={yPix(1)} />
        <text className="fig12-axis-label" x={W - 8} y={yPix(1) - 5} textAnchor="end">ratio = 1, no advantage left</text>

        <polyline className="fig-qml-depth-line" points={line} />
        {points.map((p, i) => (
          <g key={p.layers}>
            <circle className="fig-qml-depth-dot" cx={xPix(i)} cy={yPix(p.ratio)} r="3" />
            <text className="fig12-axis-label" x={xPix(i)} y={H - 4} textAnchor="middle">{p.layers}</text>
          </g>
        ))}
      </svg>

      <p className="fig12-label">
        Re-uploading layers, on the horizontal axis, at a fixed width of {QML_PLATEAU_WIDTH} qubits. The local-to-global gradient-variance ratio, on the vertical.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Ratio at {first.layers} layer{first.layers > 1 ? 's' : ''}</dt>
          <dd className="is-key">{first.ratio.toFixed(2)}</dd>
        </div>
        <div>
          <dt>Ratio at {last.layers} layers</dt>
          <dd className={last.ratio < 1.3 ? 'is-bad' : ''}>{last.ratio.toFixed(2)}</dd>
        </div>
        <div>
          <dt>Width, held fixed throughout</dt>
          <dd>{QML_PLATEAU_WIDTH} qubits</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${last.ratio < 1.3 ? ' is-warn' : ' is-on'}`}>
        A single-qubit readout starts with several times more gradient
        variance than a whole-register readout does, at shallow re-upload
        depth. Both figures move together as depth grows: the encoding
        figure's spectrum widens, and this ratio falls toward one, the same
        expressivity-against-trainability trade the VQA chapter found for a
        generic ansatz, now measured for the encoding step itself.
      </p>

      <p className="fig12-note">
        Both curves are noisy at a low sample count; raise it if a dip looks
        suspicious. The circuit here re-encodes a fixed input at every
        layer, which is not the same circuit the encoding figure's one-qubit
        spectrum uses, but the same measurement method, applied at a width
        that lets a local and a global readout actually differ.
      </p>
    </div>
  )
}
