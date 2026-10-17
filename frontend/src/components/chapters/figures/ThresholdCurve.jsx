import { useMemo, useState } from 'react'
import {
  CHANNELS, bareError, breakEven, channelById, concatCost, concatenate, helps, logicalError,
} from './qec.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - whether encoding actually helps, which depends on the noise.
 *
 * Almost every account of error correction draws one curve here: the logical
 * error rate 3p^2 - 2p^3 dipping below the diagonal, crossing it at p = 0.5,
 * and the reader concludes that encoding helps as long as the hardware is
 * better than a coin flip. That curve is correct and the conclusion drawn from
 * it is not, because it assumes the only thing that can go wrong is a bit flip.
 *
 * Switch the channel to depolarizing, which is the honest model of a real
 * device, and the curve moves above the diagonal and stays there. The three
 * qubit code cannot touch a phase error and there are now three qubits for one
 * to land on, so encoding roughly doubles the failure rate. There is no
 * crossing point to find, and the readout says so rather than printing a
 * number.
 *
 * That is not an argument against error correction. It is the argument for
 * distance 3: a code has to handle both kinds of error before the accounting
 * can come out in its favour at all. The concatenation ladder underneath then
 * shows what a code that does handle both buys you, which is the threshold
 * theorem in four rows.
 */

const W = 340
const H = 170
const PAD = 30
const LO = 1e-4
const HI = 0.5

const lx = (p) => PAD + ((Math.log10(p) - Math.log10(LO)) / (Math.log10(HI) - Math.log10(LO))) * (W - 2 * PAD)
const ly = (p) => PAD + (1 - (Math.log10(Math.max(p, 1e-9)) - Math.log10(1e-8)) / (Math.log10(1) - Math.log10(1e-8))) * (H - 2 * PAD)

export default function ThresholdCurve() {
  const [channel, setChannel] = useState('bitflip')
  const [p, setP] = useState(0.02)

  const curves = useMemo(() => Object.fromEntries(CHANNELS.map((c) => [
    c.id,
    Array.from({ length: 121 }, (_, i) => {
      const q = LO * (HI / LO) ** (i / 120)
      return `${lx(q).toFixed(1)},${ly(logicalError(q, c.id)).toFixed(1)}`
    }).join(' '),
  ])), [])

  const bare = Array.from({ length: 121 }, (_, i) => {
    const q = LO * (HI / LO) ** (i / 120)
    return `${lx(q).toFixed(1)},${ly(bareError(q)).toFixed(1)}`
  }).join(' ')

  const info = channelById(channel)
  const logical = logicalError(p, channel)
  const winning = helps(p, channel)
  const cross = breakEven(channel)
  const ladder = concatenate(p, 4, channel)

  return (
    <div className="fig12-panel fig-qec-threshold">
      <div className="fig12-chips" role="group" aria-label="Which noise channel">
        {CHANNELS.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`fig12-chip${c.id === channel ? ' is-active' : ''}`}
            aria-pressed={c.id === channel}
            onClick={() => setChannel(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <svg
        className="fig-qec-threshold-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Logical error rate against physical error rate, with the do-nothing diagonal drawn across it"
      >
        <polyline className="fig-qec-bare" points={bare} />
        {CHANNELS.filter((c) => c.id !== channel).map((c) => (
          <polyline key={c.id} className="fig-qec-curve is-ghost" points={curves[c.id]} />
        ))}
        <polyline className={`fig-qec-curve${winning ? '' : ' is-bad'}`} points={curves[channel]} />

        <line className="fig12-axis is-faint" x1={lx(p)} y1={PAD - 8} x2={lx(p)} y2={H - PAD + 8} />
        <circle className="fig-qec-dot is-bare" cx={lx(p)} cy={ly(p)} r="4" />
        <circle className={`fig-qec-dot${winning ? '' : ' is-bad'}`} cx={lx(p)} cy={ly(logical)} r="4" />

        <text className="fig12-axis-label" x={PAD} y={H - 8}>p = 0.0001</text>
        <text className="fig12-axis-label" x={W - PAD} y={H - 8} textAnchor="end">p = 0.5</text>
        <text className="fig12-axis-label" x={PAD} y={PAD - 12}>logical error rate</text>
      </svg>

      <label className="fig12-slider">
        <span>physical error rate p = <b>{(p * 100).toFixed(2)}%</b></span>
        <input
          type="range"
          min="-4"
          max="-0.301"
          step="0.01"
          value={Math.log10(p)}
          onChange={(e) => setP(10 ** Number(e.target.value))}
          aria-valuetext={`p ${(p * 100).toFixed(2)} percent`}
        />
      </label>

      <dl className="fig12-readout">
        <div>
          <dt>Do nothing</dt>
          <dd>{bareError(p).toExponential(2)}</dd>
        </div>
        <div>
          <dt>Encode in three qubits</dt>
          <dd className={winning ? 'is-key' : 'is-bad'}>{logical.toExponential(2)}</dd>
        </div>
        <div>
          <dt>Break-even error rate</dt>
          <dd className={cross === null ? 'is-bad' : 'is-key'}>
            {cross === null ? 'there is none' : `${(cross * 100).toFixed(1)}%`}
          </dd>
        </div>
        <div>
          <dt>Encoding here is</dt>
          <dd className={winning ? 'is-key' : 'is-bad'}>
            {winning ? `${(bareError(p) / logical).toFixed(1)} times better` : `${(logical / bareError(p)).toFixed(1)} times worse`}
          </dd>
        </div>
      </dl>
      <SettledReadout
        text={`${info.label}: do nothing ${bareError(p).toExponential(2)}, encoded ${logical.toExponential(2)}, encoding is ${winning ? `${(bareError(p) / logical).toFixed(1)} times better` : `${(logical / bareError(p)).toFixed(1)} times worse`}.`}
      />

      <p className={`fig12-verdict${winning ? ' is-on' : ' is-warn'}`}>{info.note}</p>

      <p className="fig12-label">
        Concatenation: encode the encoded qubits again, and again.
      </p>
      <table className="fig12-table fig-qec-table fig-qec-ladder">
        <thead>
          <tr><th>Levels</th><th>Physical qubits</th><th>Error rate</th></tr>
        </thead>
        <tbody>
          {ladder.map((rate, level) => (
            <tr key={level}>
              <th scope="row">{level}</th>
              <td>{concatCost(level)}</td>
              <td className={rate < p ? 'is-key' : 'is-neg'}>{rate.toExponential(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig12-note">
        Below the break-even point each level squares the error rate while the
        qubit count only triples. Squaring beats tripling, so the error falls
        doubly exponentially for an exponential price, and any accuracy you name
        is reachable at some finite cost. Above the break-even point the same
        table runs the other way and every level makes it worse. That gap is the
        threshold theorem, and it is why the number a hardware team quotes is a
        gate error rate rather than a qubit count.
      </p>
    </div>
  )
}
