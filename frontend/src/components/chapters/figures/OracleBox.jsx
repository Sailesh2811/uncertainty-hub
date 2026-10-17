import { useState } from 'react'
import { oraclesFor, truthTable, onesCount, classify } from './deutsch.js'

/**
 * Fig. — the black box, and the promise attached to it.
 *
 * The chapter cannot start with the algorithm, because the algorithm answers a
 * question the reader has not been given yet. So this figure gives it: here is
 * a function you may query but not read, here is its truth table once you have
 * paid to see it, and here is the count that decides which of the two legal
 * kinds it is.
 *
 * The count is the point. "Constant or balanced" sounds like a property you
 * would have to reason about, and it is not: it is a tally of the ones column,
 * and the promise says that tally is either 0, all, or exactly half. The
 * illegal oracles are on the chips from the start rather than held back for
 * part 08, so a reader who tries one early finds out immediately that the
 * classification has a third answer and that the promise is doing work.
 *
 * The table is hidden until asked for, which is not decoration. Everything the
 * rest of the chapter does is about not being allowed this view.
 */
export default function OracleBox() {
  const [n, setN] = useState(2)
  const [pick, setPick] = useState('balanced_first')
  const [open, setOpen] = useState(false)

  const options = oraclesFor(n)
  const oracle = options.find((o) => o.id === pick) ?? options[0]
  const rows = truthTable(oracle, n)
  const ones = onesCount(oracle, n)
  const kind = classify(oracle, n)
  const size = 2 ** n

  const bits = (x) => x.toString(2).padStart(n, '0')

  return (
    <div className="fig9-panel fig-dj-box">
      <div className="fig9-chips" role="group" aria-label="Oracle">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`fig9-chip${o.id === oracle.id ? ' is-active' : ''}${o.illegal ? ' is-illegal' : ''}`}
            onClick={() => { setPick(o.id); setOpen(false) }}
          >
            {o.label}
          </button>
        ))}
      </div>

      <label className="fig9-slider">
        <span>Input bits n = <b>{n}</b>, so there are <b>{size}</b> possible inputs</span>
        <input
          type="range"
          min="1"
          max="4"
          value={n}
          onChange={(e) => {
            const next = Number(e.target.value)
            setN(next)
            if (!oraclesFor(next).some((o) => o.id === pick)) setPick('balanced_first')
            setOpen(false)
          }}
          aria-valuetext={`n ${n} bits, ${size} possible inputs`}
        />
      </label>

      <div className="fig-dj-box-face">
        <div className="fig-dj-box-io">
          <span className="fig-dj-box-port">x, {n} bit{n > 1 ? 's' : ''}</span>
          <span className="fig-dj-box-body">f</span>
          <span className="fig-dj-box-port">f(x), 1 bit</span>
        </div>
        <p className="fig9-note">
          You may hand it an x and read back f(x). You may not open it. The
          promise is that f is one of the two legal kinds, and the task is to
          say which, using as few queries as possible.
        </p>
      </div>

      {open ? (
        <>
          <table className="fig9-table fig-dj-truth">
            <thead>
              <tr><th>x</th><th>as bits</th><th>f(x)</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.x} className={row.fx ? 'is-one' : ''}>
                  <td>{row.x}</td>
                  <td>{bits(row.x)}</td>
                  <td className={row.fx ? 'is-key' : ''}>{row.fx}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p className="fig9-label">
            Ones in the f(x) column: <b>{ones}</b> out of {size}.
            {' '}Half of {size} is {size / 2}.
          </p>
        </>
      ) : (
        <button type="button" className="fig9-btn is-primary" onClick={() => setOpen(true)}>
          Open the box and read the whole table
        </button>
      )}

      <p className={`fig9-verdict${kind === 'neither' ? ' is-warn' : ' is-on'}`}>
        {kind === 'constant' && `Constant. Every input gives the same answer, so the ones column is ${ones === 0 ? 'empty' : 'full'}.`}
        {kind === 'balanced' && `Balanced. Exactly ${ones} of the ${size} inputs give 1, which is half of them.`}
        {kind === 'neither' && `Neither. ${ones} of ${size} inputs give 1, which is not zero, not all, and not half. This function is not allowed to be handed to the algorithm, and part 08 is about what happens when it is.`}
      </p>
    </div>
  )
}
