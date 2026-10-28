import { useMemo, useState } from 'react'
import { siftedMean, siftedSpread } from '../../../lib/quantum/qkdAttacks.js'
import { seededRng } from '../../../lib/quantum/tomography.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - how many rounds survive sifting.
 *
 * Choose the number of rounds n. The histogram is 400 links of n rounds each
 * (seeded, so the picture is the same every visit); each round is kept when
 * Bob's random basis matches Alice's, with probability 1/2. The band is the
 * mean n/2 plus and minus one spread √n/2. Most links land inside it, and the
 * band narrows as a share of n while it widens in absolute terms.
 */

const W = 300
const H = 150
const PAD = 26
const LINKS = 400
const BINS = 24

export default function QkdSift() {
  const [n, setN] = useState(1000)
  const mean = siftedMean(n)
  const sd = siftedSpread(n)

  const { counts, lo, hi, inside } = useMemo(() => {
    const rng = seededRng(91)
    const lengths = []
    for (let t = 0; t < LINKS; t++) {
      let kept = 0
      for (let i = 0; i < n; i++) if (rng() < 0.5) kept++
      lengths.push(kept)
    }
    const from = mean - 4 * sd
    const to = mean + 4 * sd
    const c = new Array(BINS).fill(0)
    for (const L of lengths) {
      const b = Math.floor(((L - from) / (to - from)) * BINS)
      if (b >= 0 && b < BINS) c[b]++
    }
    return { counts: c, lo: from, hi: to, inside: lengths.filter((L) => Math.abs(L - mean) <= sd).length }
  }, [n, mean, sd])

  const top = Math.max(...counts)
  const sx = (v) => PAD + ((W - 2 * PAD) * (v - lo)) / (hi - lo)
  const bw = (W - 2 * PAD) / BINS

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Rounds n</span>
          <input type="range" min="100" max="2000" step="100" value={n} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Rounds n" aria-valuetext={String(n)} />
          <b>{n}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" style={{ maxWidth: '22rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`Sifted lengths of ${LINKS} links of ${n} rounds. Mean ${mean}, spread ${sd.toFixed(1)}. ${inside} of ${LINKS} land within one spread.`}>
        <rect x={sx(mean - sd)} y={PAD - 8} width={sx(mean + sd) - sx(mean - sd)} height={H - 2 * PAD + 8} fill="var(--signal)" opacity="0.12" />
        {counts.map((c, i) => (
          <rect key={i} x={PAD + i * bw + 1} y={H - PAD - ((H - 2 * PAD) * c) / top} width={bw - 2} height={((H - 2 * PAD) * c) / top} fill="var(--ch-accent)" />
        ))}
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={sx(mean)} y1={PAD - 8} x2={sx(mean)} y2={H - PAD} stroke="var(--text-secondary)" strokeDasharray="3 3" />
        <text x={sx(mean)} y={PAD - 12} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">n/2 = {mean}</text>
        {[mean - 2 * sd, mean + 2 * sd].map((v) => (
          <text key={v} x={sx(v)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{Math.round(v)}</text>
        ))}
        <text x={W / 2} y={H - 3} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">sifted length</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Mean n/2 = <b>{mean}</b></span>
        <span>Spread √n/2 = <b>{sd.toFixed(1)}</b></span>
        <span>Within one spread: <b>{inside} of {LINKS}</b></span>
      </p>
      <SettledReadout text={`${n} rounds: sifted length ${mean} plus or minus ${sd.toFixed(1)}; ${inside} of ${LINKS} links inside.`} />
    </div>
  )
}
