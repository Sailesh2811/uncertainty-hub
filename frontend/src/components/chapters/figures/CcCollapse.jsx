import { useState } from 'react'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the collapse argument, one step at a time.
 *
 * The polynomial hierarchy is drawn as a ladder of levels Σ1 = NP, Σ2, Σ3,
 * Σ4 and so on, with P^PP above it (Toda). Stepping through the argument of
 * Bremner, Jozsa and Shepherd (2011) and Aaronson and Arkhipov (2011): if a
 * classical sampler matched the quantum one, PostBPP would equal PostBQP = PP,
 * and every level above the third would fold onto Σ3.
 */

const STEPS = [
  { head: 'Assume', text: 'A classical randomised algorithm samples from the output distribution of every circuit in the family, exactly or within a constant factor on each probability.', light: [] },
  { head: 'Postselect', text: 'Allow both machines to keep only the runs in which a chosen output bit reads 0. Classical machines with this power form PostBPP, quantum ones PostBQP. The assumption makes the two equal.', light: ['post'] },
  { head: 'PostBQP = PP', text: 'Aaronson proved in 2005 that postselected quantum computing is exactly PP. So PP = PostBPP.', light: ['post', 'pp'] },
  { head: 'PostBPP is low', text: <>PostBPP ⊆ BPP<sup>NP</sup> ⊆ Σ3: a postselected classical machine sits inside the third level.</>, say: 'PostBPP is inside BPP with an NP oracle, which is inside Σ3: a postselected classical machine sits inside the third level.', light: ['post', 'pp', 's3'] },
  { head: 'Toda', text: <>Toda proved in 1991 that the whole hierarchy fits inside P<sup>PP</sup>, polynomial time with a PP oracle.</>, say: 'Toda proved in 1991 that the whole hierarchy fits inside P with a PP oracle.', light: ['ppp', 'pp'] },
  { head: 'Collapse', text: <>So PH ⊆ P<sup>PP</sup> = P<sup>PostBPP</sup> ⊆ BPP<sup>NP</sup> ⊆ Σ3. Every level above the third equals the third: the hierarchy collapses. Since this is believed false, the assumed sampler is believed not to exist.</>, say: 'So PH is inside Σ3. Every level above the third equals the third: the hierarchy collapses. Since this is believed false, the assumed sampler is believed not to exist.', light: ['s3', 'collapse'] },
]

const LEVELS = [
  { id: 'ppp', label: 'P', sup: 'PP', y: 14 },
  { id: 's5', label: 'PH = all levels', y: 40 },
  { id: 's4', label: 'Σ4', y: 66 },
  { id: 's3', label: 'Σ3', y: 92 },
  { id: 's2', label: 'Σ2', y: 118 },
  { id: 's1', label: 'Σ1 = NP', y: 144 },
]

export default function CcCollapse() {
  const [i, setI] = useState(0)
  const s = STEPS[i]
  const on = (id) => s.light.includes(id)
  const collapsed = on('collapse')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Step of the argument">
        {STEPS.map((st, j) => (
          <button key={st.head} type="button" className={`fig-dm-chip${i === j ? ' is-on' : ''}`} aria-pressed={i === j} onClick={() => setI(j)}>
            {j + 1}. {st.head}
          </button>
        ))}
      </div>

      <svg viewBox="0 0 300 170" role="img" style={{ width: '100%', maxWidth: '22rem', display: 'block', margin: '0 auto' }}
        aria-label={`Step ${i + 1}: ${s.head}. ${collapsed ? 'Levels four and up fold onto level three.' : ''}`}>
        {LEVELS.map((l) => {
          const folded = collapsed && (l.id === 's4' || l.id === 's5')
          const y = folded ? 92 : l.y
          const hot = on(l.id) || (collapsed && l.id === 's3')
          return (
            <g key={l.id} style={{ transition: 'transform 0.4s' }}>
              <rect x={20} y={y - 10} width={150} height={20} rx="3"
                fill={hot ? 'var(--ch-accent)' : 'var(--surface-soft)'} stroke="var(--border-strong)"
                opacity={folded ? 0.45 : 1} />
              <text x={95} y={y + 4} fontSize="10" textAnchor="middle" fill={hot ? 'var(--on-accent)' : 'var(--text-secondary)'}
                opacity={folded ? 0 : 1}>{l.label}{l.sup && <tspan dy="-4" fontSize="7">{l.sup}</tspan>}</text>
            </g>
          )
        })}
        {collapsed && <text x={176} y={96} fontSize="10" fill="var(--text-primary)">Σ3 = Σ4 = ... = PH</text>}
        <rect x={200} y={20} width={88} height={40} rx="3" fill={on('pp') ? 'var(--ch-accent)' : 'var(--surface-soft)'} stroke="var(--border-strong)" />
        <text x={244} y={36} fontSize="10" textAnchor="middle" fill={on('pp') ? 'var(--on-accent)' : 'var(--text-secondary)'}>PP</text>
        <text x={244} y={50} fontSize="9" textAnchor="middle" fill={on('pp') ? 'var(--on-accent)' : 'var(--text-muted)'}>= PostBQP</text>
        {!collapsed && (
          <>
            <rect x={200} y={120} width={88} height={40} rx="3" fill={on('post') ? 'var(--ch-accent)' : 'var(--surface-soft)'} stroke="var(--border-strong)" />
            <text x={244} y={136} fontSize="10" textAnchor="middle" fill={on('post') ? 'var(--on-accent)' : 'var(--text-secondary)'}>PostBPP</text>
            <text x={244} y={150} fontSize="9" textAnchor="middle" fill={on('post') ? 'var(--on-accent)' : 'var(--text-muted)'}>{i >= 1 ? '= PostBQP if...' : 'classical'}</text>
          </>
        )}
      </svg>

      <p className="fig-dm-note"><b>{s.head}.</b> {s.text}</p>
      <SettledReadout text={`Step ${i + 1}, ${s.head}: ${s.say ?? s.text}`} />
    </div>
  )
}
