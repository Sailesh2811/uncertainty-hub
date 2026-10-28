import { Link } from 'react-router-dom'
import { Award } from 'lucide-react'
import PathNode from './PathNode.jsx'
import { checkpointProgress } from '../../lib/qpath.js'

/**
 * One checkpoint: a course, drawn as a barrier across the wire followed by
 * its run of nodes.
 *
 * The barrier is the dashed rule from circuit notation, which is what a
 * checkpoint is here: everything before it is settled, everything after it
 * assumes it. The bar underneath is sticky, so while a reader is inside a
 * checkpoint the page keeps saying which one and how much of it is left,
 * without a floating widget. It is a direct child of the section rather than
 * of the header, because a sticky element is held by its parent: inside the
 * header it would unpin the moment the title scrolled away.
 *
 * A checkpoint with no practice test says so. Information is one lesson old
 * and nothing covers it yet, and an empty space where every other checkpoint
 * has a check reads as a bug rather than as a gap.
 */
export default function Checkpoint({ checkpoint, state, done, currentId, currentRef, action }) {
  const progress = checkpointProgress(checkpoint, done)
  const hasTest = checkpoint.nodes.some((n) => n.kind === 'test')
  // Has the reader been through here? Either they finished something in it,
  // or they are standing in it right now. It is what paints this stretch of
  // wire, so the spine does not break back to a hairline at every barrier.
  const started = progress.done > 0 || checkpoint.nodes.some((n) => n.id === currentId)
  const lessons = checkpoint.lessonCount
  const hours = checkpoint.minutes >= 60
    ? `about ${Math.round(checkpoint.minutes / 60)} h reading`
    : `about ${checkpoint.minutes} min reading`

  return (
    <section
      className={`qp-cp${progress.complete ? ' is-complete' : ''}`}
      data-started={started ? 'true' : 'false'}
      aria-labelledby={`qp-cp-${checkpoint.key}`}
    >
      <header className="qp-cp-head">
        <span className="qp-cp-rail" aria-hidden="true" />
        <span className="qp-cp-num" aria-hidden="true">
          {String(checkpoint.number).padStart(2, '0')}
        </span>
        <div className="qp-cp-text">
          <p className="qp-cp-eyebrow">
            Checkpoint {checkpoint.number}
            <span aria-hidden="true"> {'·'} </span>
            {checkpoint.span}
          </p>
          <h2 className="qp-cp-title" id={`qp-cp-${checkpoint.key}`}>{checkpoint.title}</h2>
          <p className="qp-cp-sub">{checkpoint.subtitle}</p>
          <p className="qp-cp-facts">
            {lessons} lesson{lessons === 1 ? '' : 's'}
            <span aria-hidden="true"> {'·'} </span>
            {hours}
            <span aria-hidden="true"> {'·'} </span>
            Assumes: {checkpoint.needs}
          </p>
          {!hasTest && (
            <p className="qp-cp-gap">No practice test covers this checkpoint yet.</p>
          )}
        </div>
      </header>

      <div className="qp-cp-bar">
        <span className="qp-cp-rail" aria-hidden="true" />
        <div className="qp-cp-bar-text">
          <span className="qp-cp-bar-name">{checkpoint.short}</span>
          <span className="qp-cp-bar-count">
            {progress.done} of {progress.total} done
          </span>
          <span
            className="qp-meter"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.done}
            aria-label={`${checkpoint.title} progress`}
          >
            {/* scaleX, not width: the design system draws every progress line
                on the compositor so a long path does not relayout on a tick. */}
            <span className="qp-meter-fill" style={{ transform: `scaleX(${progress.fraction})` }} />
          </span>
        </div>
      </div>

      <ol className="qp-nodes">
        {checkpoint.nodes.map((node) => (
          <PathNode
            key={node.id}
            ref={node.id === currentId ? currentRef : undefined}
            node={node}
            state={state[node.id]}
            travelled={state[node.id] === 'done' || node.id === currentId}
            isCurrent={node.id === currentId}
            action={node.id === currentId ? action : null}
          />
        ))}
      </ol>

      {progress.complete && (
        <footer className="qp-cp-foot">
          <span className="qp-cp-rail" aria-hidden="true" />
          <Link className="qp-cert" to={checkpoint.certificateHref}>
            <Award size={16} aria-hidden="true" />
            Course certificate for {checkpoint.short}
          </Link>
        </footer>
      )}
    </section>
  )
}
