import { useMemo, useState } from 'react'
import { fourierMagnitudes, fixedWeights, ENCODING_LAYER_STEPS } from './qmlSurvey.js'

/**
 * Fig. — how many times an input is re-encoded sets the richest function of
 * that input a one-qubit circuit can represent.
 *
 * Each bar is the magnitude of one integer Fourier component of <Z> as a
 * function of the encoded input x, for a circuit built from `layers` repeats
 * of "encode x, then two trainable rotations." No component past frequency
 * `layers` is ever measurably nonzero, because the encoding gate's generator
 * has eigenvalues +-1/2 and `layers` copies of it can only ever sum to an
 * integer no larger than `layers`. That bound holds for any trainable
 * weights at all; only how the model spends its budget across the allowed
 * frequencies depends on them.
 */

const W = 340
const H = 150
const PAD_X = 30
const PAD_Y = 16
const MAX_FREQ = 5

const xPix = (i, count) => PAD_X + (i / count) * (W - 2 * PAD_X)
const yPix = (mag) => PAD_Y + (1 - mag / 0.55) * (H - 2 * PAD_Y)

export default function QmlReuploadSpectrum() {
  const [layerIndex, setLayerIndex] = useState(3)
  const layers = ENCODING_LAYER_STEPS[layerIndex]

  const mags = useMemo(() => {
    const weights = fixedWeights(2 * layers)
    return fourierMagnitudes(weights, layers, MAX_FREQ)
  }, [layers])

  const barW = (W - 2 * PAD_X) / (mags.length + 1) * 0.6
  const highestNonzero = [...mags].reverse().find((m) => m.mag > 1e-6)?.freq ?? 0

  return (
    <div className="fig12-panel fig-qml-spectrum">
      <div className="fig12-chips" role="group" aria-label="How many times the input is re-uploaded">
        {ENCODING_LAYER_STEPS.map((n, i) => (
          <button
            key={n}
            type="button"
            className={`fig12-chip${i === layerIndex ? ' is-active' : ''}`}
            onClick={() => setLayerIndex(i)}
          >
            {n} layer{n > 1 ? 's' : ''}
          </button>
        ))}
      </div>

      <svg className="fig-qml-spectrum-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Magnitude of each Fourier frequency of the model output, against frequency">
        <line className="fig12-axis is-faint" x1={PAD_X} y1={yPix(0)} x2={W - 8} y2={yPix(0)} />
        {mags.map((m, i) => (
          <g key={m.freq}>
            <rect
              className={`fig-qml-spectrum-bar${m.freq <= layers ? ' is-reachable' : ' is-forbidden'}`}
              x={xPix(i, mags.length) - barW / 2}
              y={yPix(m.mag)}
              width={barW}
              height={Math.max(0, yPix(0) - yPix(m.mag))}
            />
            <text className="fig12-axis-label" x={xPix(i, mags.length)} y={H - 4} textAnchor="middle">{m.freq}</text>
          </g>
        ))}
        <text className="fig12-axis-label" x={W - 8} y={12} textAnchor="end">frequency</text>
      </svg>

      <p className="fig12-label">
        Integer frequency, on the horizontal axis. The magnitude of that
        frequency's contribution to &lt;Z&gt;(x), on the vertical.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Re-uploading layers</dt>
          <dd className="is-key">{layers}</dd>
        </div>
        <div>
          <dt>Highest frequency with nonzero weight</dt>
          <dd>{highestNonzero}</dd>
        </div>
        <div>
          <dt>Frequency {layers + 1} and beyond</dt>
          <dd className="is-bad">exactly zero</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-on">
        Every bar past the layer count is zero, not small: the bound is
        exact, not a trend that happens to hold in this sample. A one-layer
        encoding can only ever produce a function with frequencies -1, 0 and
        +1 in x, which is too coarse to fit a target with two separate bumps
        no matter how the trainable rotations are tuned. More layers buy a
        richer spectrum to fit with.
      </p>

      <p className="fig12-note">
        The trainable rotations between encodings do not add a new
        frequency; they only redistribute how much weight each already-
        available frequency gets. That distinction is what part three's
        figure prices: the same re-uploading depth that widens the spectrum
        here also drives the gradient toward zero there.
      </p>
    </div>
  )
}
