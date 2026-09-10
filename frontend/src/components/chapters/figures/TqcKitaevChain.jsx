import { useMemo, useState } from 'react'
import { CHAIN_LENGTHS, CHAIN_MU_STEPS, kitaevSpectrum, splittingCurve } from './topological.js'

/**
 * Fig. - where a protected qubit comes from, measured rather than asserted.
 *
 * The vertical axis is the splitting: the energy difference between the
 * chain's two ground states, which is the same thing as the energy cost of
 * flipping the qubit. It is drawn on a log scale, because the claim being
 * made is that it falls off exponentially with the length of the wire, and
 * an exponential is a straight line on a log axis or it is not exponential.
 *
 * The chemical potential is the only control, and it is the one that decides
 * whether the wire is in the topological phase at all. Inside the phase the
 * line is straight and steep. Outside it the line is flat and near the top,
 * which is the honest picture of what "no zero mode" looks like: not a
 * larger number, a number that stops caring how long the wire is.
 */

const W = 340
const H = 170
const PAD_L = 42
const PAD_R = 12
const PAD_T = 14
const PAD_B = 26

// The axis floor. Machine zero has no place on a log scale, and at the sweet
// spot the splitting is machine zero, so the figure says so in words instead
// of drawing a line at minus infinity.
const FLOOR = 1e-8

const xPix = (sites) => {
  const lo = CHAIN_LENGTHS[0]
  const hi = CHAIN_LENGTHS.at(-1)
  return PAD_L + ((sites - lo) / (hi - lo)) * (W - PAD_L - PAD_R)
}

const yPix = (value) => {
  const l = Math.log10(Math.max(value, FLOOR))
  const top = 0.5
  const bottom = Math.log10(FLOOR)
  return PAD_T + ((top - l) / (top - bottom)) * (H - PAD_T - PAD_B)
}

export default function TqcKitaevChain() {
  const [muIndex, setMuIndex] = useState(2)
  const mu = CHAIN_MU_STEPS[muIndex]

  const curve = useMemo(() => splittingCurve(mu), [mu])
  const info = useMemo(() => kitaevSpectrum(13, mu), [mu])

  const flat = curve.map((p) => `${xPix(p.sites)},${yPix(p.splitting)}`).join(' ')
  const sweetSpot = mu === 0
  const perSite = mu > 0 && mu < 2 ? mu / 2 : null

  return (
    <div className="fig12-panel fig-tqc-chain">
      <div className="fig12-chips" role="group" aria-label="Chemical potential, in units of the hopping">
        {CHAIN_MU_STEPS.map((value, i) => (
          <button
            key={value}
            type="button"
            className={`fig12-chip${i === muIndex ? ' is-active' : ''}`}
            onClick={() => setMuIndex(i)}
          >
            mu = {value}
          </button>
        ))}
      </div>

      <svg
        className="fig-tqc-chain-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Energy splitting between the two ground states, against chain length, on a logarithmic scale"
      >
        {[1, 1e-2, 1e-4, 1e-6, 1e-8].map((tick) => (
          <g key={tick}>
            <line className="fig12-axis is-faint" x1={PAD_L} y1={yPix(tick)} x2={W - PAD_R} y2={yPix(tick)} />
            <text className="fig12-axis-label" x={PAD_L - 6} y={yPix(tick) + 3} textAnchor="end">
              {tick === 1 ? '1' : `1e${Math.round(Math.log10(tick))}`}
            </text>
          </g>
        ))}

        {sweetSpot ? (
          <text className="fig12-axis-label" x={(W + PAD_L) / 2} y={yPix(FLOOR) - 10} textAnchor="middle">
            exactly zero at every length
          </text>
        ) : (
          <polyline className="fig-tqc-chain-line" points={flat} />
        )}

        {!sweetSpot && curve.map((p) => (
          <circle key={p.sites} className="fig-tqc-chain-dot" cx={xPix(p.sites)} cy={yPix(p.splitting)} r={2.6} />
        ))}

        {CHAIN_LENGTHS.map((sites) => (
          <text key={sites} className="fig12-axis-label" x={xPix(sites)} y={H - 8} textAnchor="middle">{sites}</text>
        ))}
        <text className="fig12-axis-label" x={W - PAD_R} y={H - 8} textAnchor="end">sites</text>
      </svg>

      <p className="fig12-label">
        Chain length along the bottom. The splitting between the two ground
        states up the side, on a log scale, so an exponential decay is a
        straight line.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Phase</dt>
          <dd className={info.topological ? 'is-key' : 'is-bad'}>
            {info.topological ? 'topological' : 'trivial'}
          </dd>
        </div>
        <div>
          <dt>Splitting at 13 sites</dt>
          <dd>{info.splitting < 1e-9 ? '0 (exactly)' : info.splitting.toExponential(2)}</dd>
        </div>
        <div>
          <dt>Bulk gap</dt>
          <dd>{info.bulkGap.toFixed(3)}</dd>
        </div>
      </dl>

      {sweetSpot && (
        <p className="fig12-verdict is-on">
          At mu = 0 with the hopping and the pairing equal, the two end modes
          are completely decoupled from each other and from everything in
          between. The splitting is not small here. It is zero to machine
          precision at every length the sweep tries, which is what an
          unpaired Majorana mode looks like when nothing is left over to pair
          it with.
        </p>
      )}

      {perSite !== null && (
        <p className="fig12-verdict is-on">
          The line is straight, and its slope is not a fitted number: each
          extra site multiplies the splitting by exactly mu / 2t, which is{' '}
          {perSite.toFixed(2)} here. Doubling the wire squares the error.
          That is the whole promise of topological protection, and it is a
          property of the material rather than of a code anyone designed.
        </p>
      )}

      {!info.topological && (
        <p className="fig12-verdict is-warn">
          Past mu = 2t the gap has closed and reopened in the trivial phase,
          and the lowest state is an ordinary excitation sitting near |mu| -
          2t. Notice what changed: the line is flat. Making the wire longer
          buys nothing at all, because there is no protected pair of end
          modes left to separate.
        </p>
      )}

      <p className="fig12-note">
        Every point is an exact diagonalization of the Kitaev chain, not a
        fit. The horizontal axis stops at 17 sites only because that is where
        the picture is already unambiguous.
      </p>
    </div>
  )
}
