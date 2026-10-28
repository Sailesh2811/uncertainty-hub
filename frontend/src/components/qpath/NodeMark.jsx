import { createElement } from 'react'
import { Boxes, Check, CircuitBoard, Code2, Cpu, Hammer, Lock } from 'lucide-react'
import { lessonIcon } from '../../lib/lessonIcons.js'

/**
 * The glyph that sits on the wire for one node.
 *
 * The path is drawn as a circuit: the wire runs down the page and a node is
 * something applied to the reader on the way. So a lesson wears the mark it
 * already has on /learn (lib/lessonIcons.js, one drawn figure per subject), a
 * check wears the measurement meter, and the rest borrow the icons the page
 * they lead to already uses, so a challenge looks the same here and on
 * /assessment.
 *
 * Two states overrule the kind, because at 18px the state is what the reader
 * needs first: a finished node shows a tick and a locked one a padlock. The
 * kind is still in the line beside it either way.
 */

/**
 * The measurement meter from circuit notation: a dial with a needle leaving
 * it. Drawn rather than borrowed because lucide has no meter, and because
 * this is the one glyph on the page that has to mean the same thing it means
 * inside every circuit figure in the course.
 */
function MeterIcon({ size = 18 }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 20 20" fill="none"
      stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true"
    >
      <path d="M4 14.2a6.2 6.2 0 0 1 12 0" />
      <line x1="10" y1="14.2" x2="13.9" y2="8.6" />
    </svg>
  )
}

const CHALLENGE_ICONS = { circuit: CircuitBoard, code: Code2, hardware: Cpu }

export default function NodeMark({ node, state }) {
  if (state === 'locked') return <Lock size={15} aria-hidden="true" />
  if (state === 'done') return <Check size={18} aria-hidden="true" />

  switch (node.kind) {
    case 'lesson':
      // createElement, not <Icon />: lessonIcon() picks the component at
      // render time, which the lint rule against components created during
      // render would otherwise flag. Same call as Learn.jsx.
      return createElement(lessonIcon(node.key), { size: 18 })
    case 'lab':
      return <Boxes size={17} aria-hidden="true" />
    case 'test':
      return <MeterIcon size={19} />
    case 'challenge':
      return createElement(CHALLENGE_ICONS[node.challengeKind] ?? CircuitBoard, {
        size: 17, 'aria-hidden': 'true',
      })
    case 'project':
      return <Hammer size={17} aria-hidden="true" />
    default:
      return null
  }
}
