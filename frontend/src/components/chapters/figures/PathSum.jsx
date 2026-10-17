import { useState } from 'react'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the four routes through H, P(φ), H, and the two sums at the end.
 *
 * Interference is usually shown as a before and after: here is 50/50, here is
 * 100/0, and the phase did it. That is a result, not a mechanism, and the
 * reader is left with the impression that something mysterious happened in the
 * middle.
 *
 * Nothing mysterious happened. There are exactly four routes from |0⟩ to a
 * final answer, each route carries a number, and the number arriving at each
 * final answer is the sum of the two routes that land on it. Every one of
 * those numbers is written on the diagram, so a reader can add them up by hand
 * and get the figure's answer.
 *
 * The two little planes at the bottom are the addition drawn rather than
 * asserted. Two arrows laid tip to tail, and a resultant that is long when
 * they agree and short when they oppose. At φ = 180 the |0⟩ resultant has no
 * length at all, and that is the whole of what "destructive" means.
 */

const R2 = Math.SQRT1_2

const cmul = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re })
const cadd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im })
const abs = (z) => Math.hypot(z.re, z.im)

/* Tip to tail, in a box `size` across with the origin at the middle. */
function Adder({ label, first, second, size = 132 }) {
  const o = size / 2
  const k = (size / 2 - 12) / 1.05
  const pt = (z) => ({ x: o + z.re * k, y: o - z.im * k })
  const mid = pt(first)
  const end = pt(cadd(first, second))
  const total = abs(cadd(first, second))

  return (
    <div className="fig-path-adder">
      <p className="fig-path-adder-label">{label}</p>
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label}, total ${total.toFixed(2)}`}>
        <circle className="fig-path-ring" cx={o} cy={o} r={k * 1.02} />
        <line className="fig3-axis is-faint" x1="6" y1={o} x2={size - 6} y2={o} />
        <line className="fig3-axis is-faint" x1={o} y1="6" x2={o} y2={size - 6} />
        <line className="fig-path-leg" x1={o} y1={o} x2={mid.x} y2={mid.y} />
        <line className="fig-path-leg" x1={mid.x} y1={mid.y} x2={end.x} y2={end.y} />
        <line className="fig-path-sum" x1={o} y1={o} x2={end.x} y2={end.y} />
        <circle className="fig-path-tip" cx={end.x} cy={end.y} r="4" />
      </svg>
      <p className="fig-path-adder-read">
        length <b>{total.toFixed(2)}</b>, squared <b>{(total * total).toFixed(2)}</b>
      </p>
    </div>
  )
}

export default function PathSum() {
  const [deg, setDeg] = useState(180)
  const phi = (deg * Math.PI) / 180
  const ph = { re: Math.cos(phi), im: Math.sin(phi) }

  // Route amplitudes. Reading order: first H, then the phase, then second H.
  // The phase only ever multiplies a route that went through |1⟩ in the middle.
  const via0 = { re: R2, im: 0 }
  const via1 = cmul({ re: R2, im: 0 }, ph)

  const to0 = { a: cmul(via0, { re: R2, im: 0 }), b: cmul(via1, { re: R2, im: 0 }) }
  const to1 = { a: cmul(via0, { re: R2, im: 0 }), b: cmul(via1, { re: -R2, im: 0 }) }

  const p0 = abs(cadd(to0.a, to0.b)) ** 2
  const p1 = abs(cadd(to1.a, to1.b)) ** 2

  const num = (z) => {
    if (Math.abs(z.im) < 0.005) return z.re.toFixed(2)
    return `${z.re.toFixed(2)} ${z.im < 0 ? '−' : '+'} ${Math.abs(z.im).toFixed(2)}i`
  }

  return (
    <div className="fig3-panel fig-path">
      <label className="fig3-slider">
        <span>
          Phase in the middle, φ = <b>{deg}°</b>
        </span>
        <input
          type="range"
          min="0"
          max="360"
          step="1"
          value={deg}
          onChange={(e) => setDeg(Number(e.target.value))}
          aria-valuetext={`phi ${deg} degrees`}
        />
      </label>

      <table className="fig3-table fig-path-table">
        <thead>
          <tr>
            <th scope="col">Route</th>
            <th scope="col">First H</th>
            <th scope="col">Phase</th>
            <th scope="col">Second H</th>
            <th scope="col">Arrives as</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">|0⟩ → |0⟩ → |0⟩</th>
            <td>+0.71</td>
            <td>1</td>
            <td>+0.71</td>
            <td className="is-key">{num(to0.a)}</td>
          </tr>
          <tr>
            <th scope="row">|0⟩ → |1⟩ → |0⟩</th>
            <td>+0.71</td>
            <td>{num(ph)}</td>
            <td>+0.71</td>
            <td className="is-key">{num(to0.b)}</td>
          </tr>
          <tr>
            <th scope="row">|0⟩ → |0⟩ → |1⟩</th>
            <td>+0.71</td>
            <td>1</td>
            <td>+0.71</td>
            <td className="is-key">{num(to1.a)}</td>
          </tr>
          <tr>
            <th scope="row">|0⟩ → |1⟩ → |1⟩</th>
            <td>+0.71</td>
            <td>{num(ph)}</td>
            <td>−0.71</td>
            <td className="is-key">{num(to1.b)}</td>
          </tr>
        </tbody>
      </table>

      <div className="fig-path-adders">
        <Adder label="The two routes that land on 0" first={to0.a} second={to0.b} />
        <Adder label="The two routes that land on 1" first={to1.a} second={to1.b} />
      </div>

      <div className="fig3-bars">
        {[p0, p1].map((p, i) => (
          <div className="fig3-bar-row" key={i}>
            <span className="fig3-bar-key">{i}</span>
            <span className="fig3-bar-track">
              <span className="fig3-bar-fill" style={{ width: `${p * 100}%` }} />
            </span>
            <span className="fig3-bar-val">{p.toFixed(2)}</span>
          </div>
        ))}
      </div>
      <SettledReadout text={`phi ${deg} degrees: P(0) ${p0.toFixed(2)}, P(1) ${p1.toFixed(2)}.`} />

      <p className={`fig3-verdict${p0 < 0.001 || p1 < 0.001 ? ' is-on' : ''}`}>
        {p1 < 0.001
          ? 'At φ = 0 the two routes to 1 are +0.5 and −0.5. They cancel exactly, and the answer is 0 on every shot.'
          : p0 < 0.001
            ? 'At φ = 180 the two routes to 0 are +0.5 and −0.5. Those cancel instead, and the answer is 1 on every shot.'
            : 'Neither pair cancels at this setting. The lengths of the two resultants are what the bars underneath are showing.'}
      </p>
    </div>
  )
}
