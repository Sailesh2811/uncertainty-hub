import { useMemo, useState } from 'react'
import {
  beamSplitter, fourierUnitary, haarUnitary, permanent, determinant, abs2, ryserCost, determinantCost,
} from '../../../lib/quantum/photonics.js'
import { tenTo } from './fieldAxes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one photon in every input, one photon in every output.
 *
 * For an n-mode interferometer U with a photon in each input, the chance of
 * one photon in each output is |Perm U|² for bosons, |det U|² for fermions,
 * and Perm(|U|²) for distinguishable particles. The figure computes all
 * three (Ryser's formula for the permanents) and sets the cost of a
 * permanent beside the cost of a determinant.
 */

const PRESETS = [
  { id: 'bs', label: '50:50 splitter', U: () => beamSplitter(Math.PI / 4) },
  { id: 'f3', label: 'Fourier, 3 modes', U: () => fourierUnitary(3) },
  { id: 'h3', label: 'Random, 3 modes', U: () => haarUnitary(3, 1) },
  { id: 'h4', label: 'Random, 4 modes', U: () => haarUnitary(4, 1) },
]

const sci = (v) => {
  const e = Math.floor(Math.log10(v))
  const m = v / 10 ** e
  return e < 6 ? Math.round(v).toLocaleString('en-GB') : `${m.toFixed(1)} × ${tenTo(e)}`
}

export default function PhotPermanent() {
  const [id, setId] = useState('f3')
  // Memoised on the preset: each permanent was computed four times a render.
  const { U, perm, boson, fermion, dist } = useMemo(() => {
    const u = PRESETS.find((p) => p.id === id).U()
    const pm = permanent(u)
    return {
      U: u,
      perm: pm,
      boson: abs2(pm),
      fermion: abs2(determinant(u)),
      dist: permanent(u.map((r) => r.map((z) => abs2(z))))[0],
    }
  }, [id])
  const n = U.length
  const cell = Math.min(26, 120 / n)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Interferometer">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className={`fig-dm-chip${id === p.id ? ' is-on' : ''}`} aria-pressed={id === p.id}
              onClick={() => setId(p.id)}>{p.label}</button>
          ))}
        </div>
      </div>

      <svg viewBox="0 0 300 140" style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`Bosons ${boson.toFixed(3)}, distinguishable ${dist.toFixed(3)}, fermions ${fermion.toFixed(3)}.`}>
        {U.map((row, j) => row.map((z, k) => (
          <rect key={`${j}-${k}`} x={10 + k * cell} y={10 + j * cell} width={cell - 2} height={cell - 2}
            fill="var(--ch-accent)" opacity={Math.max(0.06, abs2(z))} />
        )))}
        <text x="10" y="136" fontSize="8" fill="var(--text-muted)">|U|², darker is larger</text>
        {[
          { k: 'Bosons |Perm U|²', v: boson },
          { k: 'Distinguishable', v: dist },
          { k: 'Fermions |det U|²', v: fermion },
        ].map((b, i) => (
          <g key={b.k}>
            <text x="150" y={22 + i * 36} fontSize="9" fill="var(--text-secondary)">{b.k}</text>
            <rect x="150" y={27 + i * 36} width={110 * Math.min(1, b.v)} height="10" fill="var(--ch-accent)" opacity={i === 0 ? 1 : 0.55} />
            <text x={154 + 110 * Math.min(1, b.v)} y={36 + i * 36} fontSize="8" fill="var(--text-muted)">{b.v.toFixed(3)}</text>
          </g>
        ))}
      </svg>

      <p className="fig-dm-readout">
        <span>Perm U: <b>{perm[0].toFixed(3)}{Math.abs(perm[1]) > 5e-4 ? ` ${perm[1] < 0 ? '−' : '+'} ${Math.abs(perm[1]).toFixed(3)}i` : ''}</b></span>

        <span>One photon in each output, bosons: <b>{boson.toFixed(3)}</b></span>
        <span>Distinguishable: <b>{dist.toFixed(3)}</b></span>
        <span>Fermions: <b>{fermion.toFixed(3)}</b></span>
      </p>
      <p className="fig-dm-note">
        Operations for an n by n matrix: n = 30, permanent (Ryser) <b>{sci(ryserCost(30))}</b>, determinant <b>{sci(determinantCost(30))}</b>;
        n = 50, permanent <b>{sci(ryserCost(50))}</b>, determinant <b>{sci(determinantCost(50))}</b>.
      </p>
      <SettledReadout text={`${PRESETS.find((p) => p.id === id).label}: bosons ${boson.toFixed(3)}, distinguishable ${dist.toFixed(3)}, fermions ${fermion.toFixed(3)}.`} />
    </div>
  )
}
