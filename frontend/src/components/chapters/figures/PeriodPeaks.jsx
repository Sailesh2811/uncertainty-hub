import { useState } from 'react'
import { periodicState, transform, probability, peakIndices } from './fourier.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the one thing the transform is actually good for.
 *
 * Everything up to here has been about what the QFT does and what it cannot be
 * used for. This is the payoff, and it is a single observation: the transform
 * turns a period into a position.
 *
 * Feed it a state spread evenly over every index that is a multiple of r, and
 * the output is not spread at all. It piles up on multiples of N over r, and
 * everything else cancels. So one measurement, which is all a quantum computer
 * ever gives you, lands on a peak, and the spacing of the peaks is the answer.
 *
 * That is why the shut doors of part 07 do not matter here. Nobody wants the
 * transformed vector. They want one number, r, and the transform has arranged
 * for a single random sample to be informative about it.
 *
 * The offset control is the second half of the lesson and is easy to skip. The
 * comb can start anywhere and the peaks do not move: shifting the input
 * changes every phase and no probability. That is what makes the method work
 * on a period whose starting point is unknown, which in Shor's algorithm it
 * always is.
 */
export default function PeriodPeaks() {
  const [n, setN] = useState(4)
  const [period, setPeriod] = useState(4)
  const [offset, setOffset] = useState(0)
  const [after, setAfter] = useState(true)

  const size = 2 ** n
  const r = Math.min(period, size)
  const input = periodicState(size, r, offset)
  const output = transform(input)
  const shown = after ? output : input

  const probs = shown.map(probability)
  const peak = Math.max(...probs)
  const expected = peakIndices(size, r)
  const clean = expected !== null

  return (
    <div className="fig10-panel fig-qft-peaks">
      <label className="fig10-slider">
        <span>Qubits n = <b>{n}</b>, so N = <b>{size}</b></span>
        <input
          type="range"
          min="3"
          max="5"
          value={n}
          onChange={(e) => {
            const next = Number(e.target.value)
            setN(next)
            setPeriod((p) => Math.min(p, 2 ** next))
            setOffset(0)
          }}
          aria-valuetext={`n ${n} qubits, N ${size}`}
        />
      </label>

      <label className="fig10-slider">
        <span>
          Period r = <b>{r}</b>
          {clean ? `, and N over r is ${size / r}` : ', which does not divide N exactly'}
        </span>
        <input
          type="range"
          min="2"
          max={Math.min(8, size)}
          value={r}
          onChange={(e) => { setPeriod(Number(e.target.value)); setOffset(0) }}
          aria-valuetext={`r ${r}${clean ? `, N over r is ${size / r}` : ', does not divide N'}`}
        />
      </label>

      <label className="fig10-slider">
        <span>Offset = <b>{offset}</b>, where the comb starts</span>
        <input
          type="range"
          min="0"
          max={r - 1}
          value={offset}
          onChange={(e) => setOffset(Number(e.target.value))}
          aria-valuetext={`offset ${offset}`}
        />
      </label>

      <div className="fig10-chips" role="group" aria-label="Which state to show">
        <button
          type="button"
          className={`fig10-chip${!after ? ' is-active' : ''}`}
          onClick={() => setAfter(false)}
        >
          Before the transform
        </button>
        <button
          type="button"
          className={`fig10-chip${after ? ' is-active' : ''}`}
          onClick={() => setAfter(true)}
        >
          After the transform
        </button>
      </div>

      <div className="fig-qft-bars" role="img" aria-label="Probability of each outcome">
        {probs.map((p, k) => (
          <div className="fig-qft-bar-col" key={k}>
            <div className="fig-qft-bar-track">
              <span
                className={`fig-qft-bar${after && clean && expected.includes(k) ? ' is-peak' : ''}`}
                style={{ height: `${(p / Math.max(peak, 1e-9)) * 100}%` }}
              />
            </div>
            <span className="fig-qft-bar-tick">{k}</span>
          </div>
        ))}
      </div>
      <p className="fig10-label">
        {after
          ? 'Probability of each measurement outcome after the transform.'
          : 'The state going in: an equal spread over every index r apart.'}
      </p>

      <dl className="fig10-readout">
        <div>
          <dt>Peaks expected at</dt>
          <dd className="is-key">{clean ? expected.join(', ') : 'no exact peaks'}</dd>
        </div>
        <div>
          <dt>Spacing between peaks</dt>
          <dd className="is-key">{clean ? size / r : 'smeared'}</dd>
        </div>
        <div>
          <dt>Recovered period</dt>
          <dd>{clean ? `N divided by the spacing, which is ${r}` : 'needs a continued fraction step'}</dd>
        </div>
        <div>
          <dt>Shots needed</dt>
          <dd>a handful, not {size}</dd>
        </div>
      </dl>
      <SettledReadout
        text={clean ? `Peaks expected at ${expected.join(', ')}, spacing ${size / r}.` : 'No exact peaks: r does not divide N, so the peaks smear.'}
      />

      <p className={`fig10-verdict${clean ? ' is-on' : ' is-warn'}`}>
        {!after && 'This is the input. Every outcome in the comb is equally likely, so measuring here tells you one index and nothing about the spacing.'}
        {after && clean && `The transform turned the period into a position. All the probability is on multiples of ${size / r}, so a single measurement lands on a peak, and the spacing of the peaks is N over r. Drag the offset: the peaks do not move.`}
        {after && !clean && `r = ${r} does not divide N = ${size}, so the peaks are near multiples of N over r rather than exactly on them. The probability leaks into the neighbouring outcomes. This is the real case in Shor's algorithm, and it is why a classical continued fraction step follows the measurement.`}
      </p>

      <p className="fig10-note">
        This is the shape of every useful application. Prepare a state whose
        structure is periodic, transform, measure once, and read the structure
        off where the outcome landed. Nobody ever asks for the amplitudes, which
        is exactly why the shut doors of part 07 do not close this route.
      </p>
    </div>
  )
}
