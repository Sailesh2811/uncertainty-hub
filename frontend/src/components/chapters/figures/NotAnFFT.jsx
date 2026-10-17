import { useState } from 'react'
import { shotsToRead } from './fourier.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the two doors that stop the QFT being a fast FFT.
 *
 * This is the most important figure in the chapter and the only one that
 * teaches a negative. Nearly every reader arrives believing the QFT is a
 * drop-in replacement for the FFT that runs exponentially faster, because that
 * is what the gate count appears to say and it is what most short accounts
 * imply.
 *
 * Two things are in the way and they sit at opposite ends of the circuit.
 *
 * Loading. To transform your data you must first get N numbers into the
 * amplitudes of a register. There is no cheap general way to do that: writing
 * an arbitrary vector of 2^n amplitudes takes about 2^n gates, so the loading
 * alone costs more than the classical transform you were trying to beat.
 *
 * Reading. Amplitudes are not readable. A measurement returns one index, so
 * recovering the transformed vector to any fixed precision takes a number of
 * shots that grows with N. That is the same wall chapter 4 hit with tomography
 * and it is the same answer.
 *
 * The figure lets the reader pick a register size and watch both numbers, next
 * to the gate count that was supposed to be the win. The comparison is only
 * honest when all three are on screen at once.
 */

const PRECISIONS = [
  { id: 'rough', label: 'to within 10%', eps: 0.1 },
  { id: 'ok', label: 'to within 1%', eps: 0.01 },
  { id: 'fine', label: 'to within 0.1%', eps: 0.001 },
]

const human = (v) => {
  if (v < 1000) return v.toFixed(0)
  if (v < 1e6) return `${(v / 1e3).toFixed(1)} thousand`
  if (v < 1e9) return `${(v / 1e6).toFixed(1)} million`
  if (v < 1e12) return `${(v / 1e9).toFixed(1)} billion`
  return v.toExponential(1)
}

export default function NotAnFFT() {
  const [n, setN] = useState(20)
  const [epsId, setEpsId] = useState('ok')

  const eps = PRECISIONS.find((p) => p.id === epsId) ?? PRECISIONS[1]
  const size = 2 ** n
  const gates = n + (n * (n - 1)) / 2
  const shots = shotsToRead(n, eps.eps)
  const loading = size

  // A shot is not free. At a generous million shots a second, this is how long
  // reading the answer out actually takes.
  const seconds = shots / 1e6
  const years = seconds / (60 * 60 * 24 * 365)

  return (
    <div className="fig10-panel fig-qft-notfft">
      <label className="fig10-slider">
        <span>Register size n = <b>{n}</b>, so the vector has <b>{human(size)}</b> entries</span>
        <input
          type="range"
          min="4"
          max="30"
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
          aria-valuetext={`n ${n} qubits, ${human(size)} entries`}
        />
      </label>

      <div className="fig10-chips" role="group" aria-label="Precision wanted">
        {PRECISIONS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`fig10-chip${p.id === eps.id ? ' is-active' : ''}`}
            onClick={() => setEpsId(p.id)}
          >
            Read the answer {p.label}
          </button>
        ))}
      </div>

      <ol className="fig-qft-doors">
        <li className="fig-qft-door is-shut">
          <span className="fig-qft-door-step">Before</span>
          <span className="fig-qft-door-title">Getting the data in</span>
          <span className="fig-qft-door-cost">about {human(loading)} gates</span>
          <span className="fig-qft-door-why">
            An arbitrary vector of {human(size)} amplitudes has to be written
            into the register one piece at a time. There is no general shortcut,
            so loading alone already costs more than the classical transform.
          </span>
        </li>

        <li className="fig-qft-door is-open">
          <span className="fig-qft-door-step">The transform</span>
          <span className="fig-qft-door-title">Applying the Fourier matrix</span>
          <span className="fig-qft-door-cost is-key">{gates.toLocaleString()} gates</span>
          <span className="fig-qft-door-why">
            This part is genuinely cheap, and it is the part every short account
            quotes. It is also the only part of the three that is.
          </span>
        </li>

        <li className="fig-qft-door is-shut">
          <span className="fig-qft-door-step">After</span>
          <span className="fig-qft-door-title">Getting the answer out</span>
          <span className="fig-qft-door-cost">about {human(shots)} shots</span>
          <span className="fig-qft-door-why">
            A measurement returns one index, not an amplitude. Pinning down all
            {' '}{human(size)} of them {eps.label} needs roughly one over the
            precision squared shots for each. At a million shots a second that
            is {years > 1 ? `about ${human(years)} years` : `about ${human(seconds)} seconds`}.
          </span>
        </li>
      </ol>
      <SettledReadout
        text={`n ${n}: about ${human(loading)} gates to load, ${gates.toLocaleString()} gates for the transform, about ${human(shots)} shots to read out ${eps.label}.`}
      />

      <p className="fig10-verdict is-warn">
        The transform is fast and it is sandwiched between two steps that are
        not. So the QFT is not a faster FFT, and it cannot be used as one. Any
        claim that quantum computers speed up signal processing by this route
        has quietly skipped both of the shut doors.
      </p>

      <p className="fig10-note">
        The way out is to stop asking for the vector. Every real use of the QFT
        wants <b>one number</b> that the transform has made easy to measure, not
        the transformed amplitudes themselves. Part 08 is the example that
        matters, and it is the reason the transform is in the course at all.
      </p>
    </div>
  )
}
