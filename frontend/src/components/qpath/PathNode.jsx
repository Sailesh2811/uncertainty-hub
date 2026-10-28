import { forwardRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import NodeMark from './NodeMark.jsx'
import { KIND_NAMES } from '../../lib/qpath.js'

/**
 * One node on the path.
 *
 * Every node is a link, including the ones ahead of the reader and the ones
 * the plan does not open. That is the soft gate: the path is a map of the
 * course, so it never refuses, it only says where you are. A node further
 * down the chain is drawn quieter and says so when you reach for it, and a
 * locked node leads to the route that explains the price, which is the one
 * place that knows it (Paywall.jsx).
 *
 * The one exception to "every node is a link" is the node the reader is on.
 * There the name is plain text and the action beside it is the link, because
 * two links to the same page in one row is two answers to one question, and
 * this row holds the only primary action on the page.
 *
 * `isCurrent` is passed separately from `state` on purpose. A node can be
 * both the reader's next step and locked, and when it is, it still has to be
 * the billed row: the reader's honest next move is to see what unlocks it,
 * not to find no button at all and conclude the path has ended.
 */

/** What a finished node is called, by kind. A lesson is completed, a check is passed. */
const DONE_WORDS = {
  lesson: 'completed',
  lab: 'visited',
  test: 'passed',
  challenge: 'passed',
  project: 'completed',
}

const PathNode = forwardRef(function PathNode(
  { node, state, travelled, isCurrent, action },
  ref,
) {
  const done = state === 'done'
  const locked = state === 'locked'
  const kindWord = KIND_NAMES[node.kind] ?? 'Step'

  const className = [
    'qp-node',
    `is-${state}`,
    isCurrent ? 'is-here' : '',
  ].filter(Boolean).join(' ')

  const mark = (
    <span className="qp-node-rail" aria-hidden="true">
      <span className="qp-mark">
        <NodeMark node={node} state={state} />
      </span>
    </span>
  )

  if (isCurrent) {
    return (
      <li
        ref={ref}
        className={className}
        data-kind={node.kind}
        data-travelled={travelled ? 'true' : 'false'}
      >
        {mark}
        <div className="qp-node-body">
          <p className="qp-node-kicker">
            <span className="qp-node-youarehere">You are here</span>
            <span aria-hidden="true"> {'·'} </span>
            {locked ? `${kindWord}, locked on your plan` : kindWord}
          </p>
          <h3 className="qp-node-name" aria-current="step">{node.label}</h3>
          {node.blurb && <p className="qp-node-blurb">{node.blurb}</p>}
          <p className="qp-node-meta">{node.meta}</p>
          {action && (
            <Link className="qp-go" to={action.href}>
              {action.label}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </li>
    )
  }

  return (
    <li
      ref={ref}
      className={className}
      data-kind={node.kind}
      data-travelled={travelled ? 'true' : 'false'}
    >
      {mark}
      <Link className="qp-node-link" to={node.href}>
        <span className="qp-node-name">
          {node.label}
          {done && <span className="sr-only"> ({DONE_WORDS[node.kind] ?? 'done'})</span>}
          {locked && <span className="sr-only"> (locked)</span>}
        </span>
        <span className="qp-node-meta">
          {locked ? `${kindWord}. Locked on your plan` : node.meta}
        </span>
        {state === 'ahead' && (
          <span className="qp-node-note">Further down the path. You can still open it.</span>
        )}
      </Link>
    </li>
  )
})

export default PathNode
