import { useState } from 'react'
import { winRate, TSIRELSON } from '../../../lib/quantum/bellInequality.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - three ceilings for the same game.
 *
 * Pick a kind of resource. The table gives its four correlators at the CHSH
 * settings and the bars give S and the game win rate. Pre-agreed answers top
 * out at S = 2 (75%). A Bell pair reaches 2√2 (85.4%), Tsirelson's bound. A
 * Popescu-Rohrlich box, a made-up device that still cannot be used to send a
 * message, would reach 4 (100%). Nature stops at the middle rung.
 */

const H = Math.SQRT1_2
const LEVELS = [
  { id: 'local', label: 'Pre-agreed answers', E: [1, 1, 1, 1], note: 'Everyone answers +1. Three correlators help, the last one, subtracted, costs.' },
  { id: 'quantum', label: 'A shared Bell pair', E: [H, H, H, -H], note: 'Each correlator is cos 45° in size. None is perfect, but the last one has the right sign.' },
  { id: 'pr', label: 'A PR box (hypothetical)', E: [1, 1, 1, -1], note: 'Perfect on all four. It sends no message, yet no quantum state can do it.' },
]
const fmt = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`

export default function BellLadder() {
  const [id, setId] = useState('quantum')
  const level = LEVELS.find((l) => l.id === id)
  const S = level.E[0] + level.E[1] + level.E[2] - level.E[3]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Resource">
        {LEVELS.map((l) => (
          <button key={l.id} type="button" aria-pressed={id === l.id} className={`fig-dm-chip${id === l.id ? ' is-on' : ''}`} onClick={() => setId(l.id)}>
            {l.label}
          </button>
        ))}
      </div>

      <div className="fig-dm-eigs">
        {['E(a0, b0)', 'E(a0, b1)', 'E(a1, b0)', 'E(a1, b1), subtracted'].map((k, i) => (
          <div key={k} className="fig-dm-eig">
            <span className="fig-dm-eig-key">{k}</span>
            <span className="fig-dm-eig-track">
              <span className={`fig-dm-eig-fill${level.E[i] < 0 ? ' is-neg' : ''}`} style={{ width: `${Math.abs(level.E[i]) * 50}%`, [level.E[i] < 0 ? 'right' : 'left']: '50%' }} />
            </span>
            <b>{fmt(level.E[i])}</b>
          </div>
        ))}
      </div>

      <div className="fig-dm-eigs">
        {[{ k: 'S, out of 4', v: S / 4, t: fmt(S) }, { k: 'Win rate', v: winRate(S), t: winRate(S).toFixed(3) }].map((r) => (
          <div key={r.k} className="fig-dm-eig">
            <span className="fig-dm-eig-key">{r.k}</span>
            <span className="fig-dm-bar"><span style={{ width: `${r.v * 100}%` }} /></span>
            <b>{r.t}</b>
          </div>
        ))}
      </div>

      <p className="fig-dm-note">{level.note}</p>
      <p className="fig-dm-readout">
        <span>Ceilings: <b>2</b>, <b>2√2 = {TSIRELSON.toFixed(3)}</b>, <b>4</b></span>
      </p>
      <SettledReadout text={`${level.label}: S ${fmt(S)}, win rate ${winRate(S).toFixed(3)}.`} />
    </div>
  )
}
