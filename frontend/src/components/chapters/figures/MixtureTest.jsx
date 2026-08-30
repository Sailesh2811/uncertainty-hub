import { useState } from 'react'

/**
 * Fig. — the experiment that tells a superposition from a hidden coin flip.
 *
 * The previous figure argued the difference. This one lets the reader test it,
 * which is a different thing and the one that makes the idea stick.
 *
 * Two sealed boxes. Box A prepares |+⟩ every time. Box B flips a hidden coin
 * and prepares |0⟩ or |1⟩ accordingly, so it is genuinely a bit whose value
 * you happen not to know. Measured straight away the two boxes are
 * indistinguishable, at any number of shots, which is exactly why "it is just
 * randomness we cannot see" is a reasonable thing for someone to believe.
 *
 * The second button is what separates them. One H before the measurement sends
 * |+⟩ to |0⟩, so box A becomes a certainty. Box B is |0⟩ or |1⟩ underneath, H
 * sends each of those to an even split, and the split survives the averaging,
 * so box B stays at a half. There is no setting of a hidden variable that
 * reproduces that, and no further explanation needed beyond the counters.
 */

const SHOTS = 200

function sample(kind, withH, seed) {
  let x = seed || 1
  const next = () => {
    x = (x * 1664525 + 1013904223) % 4294967296
    return x / 4294967296
  }

  let ones = 0
  for (let i = 0; i < SHOTS; i += 1) {
    if (kind === 'super') {
      // |+⟩ with an H in front is |0⟩ exactly, so it never returns a 1.
      if (!withH && next() < 0.5) ones += 1
    } else {
      // A hidden coin: |0⟩ or |1⟩, each half the time.
      const hidden = next() < 0.5 ? 1 : 0
      if (withH) {
        // H sends |0⟩ to |+⟩ and |1⟩ to |−⟩, and both read 50/50.
        if (next() < 0.5) ones += 1
      } else if (hidden === 1) ones += 1
    }
  }
  return ones
}

const BOXES = [
  {
    id: 'super',
    title: 'Box A',
    inside: 'Prepares |+⟩, the same single state every time.',
  },
  {
    id: 'mix',
    title: 'Box B',
    inside: 'Flips a hidden coin, then prepares |0⟩ or |1⟩ to match it.',
  },
]

export default function MixtureTest() {
  const [withH, setWithH] = useState(false)
  const [seed, setSeed] = useState(11)
  const [open, setOpen] = useState(false)

  const results = BOXES.map((b, i) => {
    const ones = sample(b.id, withH, seed + i * 977)
    return { ...b, ones, p1: ones / SHOTS, p0: 1 - ones / SHOTS }
  })

  const separated = withH

  return (
    <div className="fig3-panel fig-mix">
      <div className="fig3-chips" role="group" aria-label="What to do before measuring">
        <button
          type="button"
          className={`fig3-chip${!withH ? ' is-active' : ''}`}
          onClick={() => setWithH(false)}
        >
          Measure straight away
        </button>
        <button
          type="button"
          className={`fig3-chip${withH ? ' is-active' : ''}`}
          onClick={() => setWithH(true)}
        >
          Apply H, then measure
        </button>
        <button type="button" className="fig3-btn" onClick={() => setSeed((v) => v + 1)}>
          Run {SHOTS} more
        </button>
      </div>

      <div className="fig-mix-boxes">
        {results.map((r) => (
          <div key={r.id} className={`fig-mix-box${separated && r.id === 'super' ? ' is-flagged' : ''}`}>
            <p className="fig-mix-box-title">{r.title}</p>
            <p className="fig-mix-box-seal">{open ? r.inside : 'Sealed'}</p>

            <div className="fig3-bars">
              {[r.p0, r.p1].map((p, i) => (
                <div className="fig3-bar-row" key={i}>
                  <span className="fig3-bar-key">{i}</span>
                  <span className="fig3-bar-track">
                    <span className="fig3-bar-fill" style={{ width: `${p * 100}%` }} />
                  </span>
                  <span className="fig3-bar-val">{p.toFixed(2)}</span>
                </div>
              ))}
            </div>

            <p className="fig3-note">
              {SHOTS - r.ones} zeros, {r.ones} ones
            </p>
          </div>
        ))}
      </div>

      <button type="button" className="fig3-btn fig-mix-open" onClick={() => setOpen((v) => !v)}>
        {open ? 'Seal the boxes again' : 'Show what is inside'}
      </button>

      <p className={`fig3-verdict${separated ? ' is-on' : ''}`}>
        {separated
          ? 'One H before the measurement, and box A reads 0 on every shot while box B has not moved. Nothing was learned about box A in between, so the difference was already there before the H ran.'
          : 'Two counters, both hovering around a half, and no number of extra shots will separate them. Now put one H in front of the measurement.'}
      </p>
    </div>
  )
}
