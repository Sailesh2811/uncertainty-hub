import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Lock } from 'lucide-react'
import { MAP_W, MAP_H, CENTRE, ORBIT_RADII } from '../lib/conceptMap.js'
import { lessonIcon } from '../lib/lessonIcons.js'
import { isLessonFree } from '../lib/access.js'

/**
 * One track's concept map, drawn as a radial figure.
 *
 * Two layers over one coordinate space: an SVG holding the spokes and chords,
 * and HTML chips absolutely positioned on top of it. The chips are HTML rather
 * than SVG `<text>` because they carry wrapped multi-line labels, a status
 * mark, a caption and a focus ring — all of which CSS does properly and SVG
 * text does not. The two layers cannot drift because both read their
 * coordinates from lib/conceptMap.js, and the container is pinned to the same
 * aspect ratio as the viewBox so nothing is scaled non-uniformly.
 *
 * The resting state is deliberately quiet: hairline edges, no labels. Pointing
 * at (or tabbing to) a node raises its own edges, prints what each one means,
 * and dims everything unconnected — which turns the figure from a picture of a
 * syllabus into an answer to "what does this topic touch?".
 */
export default function ConceptMap({ map, completed, user }) {
  const [activeId, setActiveId] = useState(null)
  const titleId = useId()

  const { track, core, nodes, spokes, edges } = map
  const byId = new Map(nodes.map((n) => [n.id, n]))

  // An edge is live when the pointer is on one of its ends. Spokes count the
  // core as an end, so hovering an inner node lights its spoke too.
  const isLive = (edge) => activeId != null && (edge.from === activeId || edge.to === activeId)

  // Which nodes stay lit while one is active: itself and anything it links to.
  const neighbours = new Set()
  if (activeId) {
    neighbours.add(activeId)
    for (const edge of edges) {
      if (edge.from === activeId) neighbours.add(edge.to)
      if (edge.to === activeId) neighbours.add(edge.from)
    }
  }

  const activeNode = activeId ? nodes.find((n) => n.id === activeId) : null

  // What the active topic connects to, as text. These labels started life
  // drawn on the curves themselves, which is where a concept map traditionally
  // puts them and where they did not fit: a chord's midpoint lands under a
  // node chip as often as not, and three chords off one node stack their
  // captions in the same square inch. Down here they are body text at a size
  // you can read, and the lit edges above still say which pairs they describe.
  const links = activeId
    ? edges
        .filter(isLive)
        .map((edge) => {
          const other = edge.from === activeId ? edge.to : edge.from
          return { id: edge.id, label: edge.label, other: byId.get(other)?.label ?? other }
        })
    : []

  function clear() {
    setActiveId(null)
  }

  return (
    <figure
      className="cmap"
      // The surface dimensions come from the same constants the coordinates
      // do. Restating 1400 × 880 in the stylesheet would let the container's
      // aspect ratio drift from the viewBox's, which distorts every stroke and
      // slides every node chip off the line it belongs to.
      style={{
        '--_track-color': track.color,
        '--_track-rgb': track.rgb,
        '--cmap-w': MAP_W,
        '--cmap-h': MAP_H,
      }}
      aria-labelledby={titleId}
      onMouseLeave={clear}
    >
      <figcaption id={titleId} className="cmap-sr">
        Concept map for {track.topic}: {nodes.length} topics arranged around {core.label}.
        Topics on the inner ring are directly about {core.label}; lines between
        topics mark a relationship, described when a topic is selected.
      </figcaption>

      <div className="cmap-surface">
        <svg
          className="cmap-wires"
          viewBox={`0 0 ${MAP_W} ${MAP_H}`}
          aria-hidden="true"
          focusable="false"
        >
          {/* The orbits themselves, as the faintest thing on the page. They
              are not data — they are the ruling the nodes sit on, and saying
              so quietly is what makes the inner/outer distinction readable
              without a second legend. */}
          {Object.values(ORBIT_RADII).map(({ rx, ry }) => (
            <ellipse
              key={rx}
              className="cmap-orbit"
              cx={CENTRE.x}
              cy={CENTRE.y}
              rx={rx * MAP_W}
              ry={ry * MAP_H}
            />
          ))}

          {spokes.map((spoke) => (
            <line
              key={spoke.id}
              className={`cmap-spoke${activeId ? (spoke.to === activeId ? ' is-live' : ' is-dim') : ''}`}
              x1={spoke.x1}
              y1={spoke.y1}
              x2={spoke.x2}
              y2={spoke.y2}
            />
          ))}

          {edges.map((edge) => (
            <path
              key={edge.id}
              className={`cmap-edge${activeId ? (isLive(edge) ? ' is-live' : ' is-dim') : ''}`}
              d={`M ${edge.x1} ${edge.y1} Q ${edge.cx} ${edge.cy} ${edge.x2} ${edge.y2}`}
            />
          ))}

        </svg>

        {/* ── The core ── */}
        <div
          className="cmap-core"
          style={{ left: `${(CENTRE.x / MAP_W) * 100}%`, top: `${(CENTRE.y / MAP_H) * 100}%` }}
        >
          <span className="cmap-core-label">{core.label}</span>
          <span className="cmap-core-caption">{core.caption}</span>
        </div>

        {/* ── The topics ── */}
        {nodes.map((node) => {
          const Icon = lessonIcon(node.id)
          const done = completed.has(node.id)
          const locked = !user && !isLessonFree(node.id)
          const dim = activeId != null && !neighbours.has(node.id)

          const className = [
            'cmap-node',
            `is-${node.orbit}`,
            node.id === activeId ? 'is-active' : '',
            dim ? 'is-dim' : '',
            done ? 'is-done' : '',
            locked ? 'is-locked' : '',
          ]
            .filter(Boolean)
            .join(' ')

          const style = {
            left: `${(node.x / MAP_W) * 100}%`,
            top: `${(node.y / MAP_H) * 100}%`,
          }

          const body = (
            <>
              <span className="cmap-node-mark" aria-hidden="true">
                {locked ? <Lock size={12} /> : done ? <Check size={13} /> : <Icon size={15} />}
              </span>
              <span className="cmap-node-copy">
                <span className="cmap-node-num">
                  {String(node.index + 1).padStart(2, '0')}
                </span>
                <span className="cmap-node-label">{node.label}</span>
              </span>
            </>
          )

          const handlers = {
            onMouseEnter: () => setActiveId(node.id),
            onFocus: () => setActiveId(node.id),
            onBlur: clear,
          }

          // A locked lesson is a link to signing in, not a dead chip: the
          // reader can still see it exists and what it is about, which is the
          // argument for an account.
          return locked ? (
            <Link
              key={node.id}
              to="/login"
              className={className}
              style={style}
              aria-label={`${node.label} — sign in to open`}
              {...handlers}
            >
              {body}
            </Link>
          ) : (
            <Link
              key={node.id}
              to={`${track.linkPrefix}${node.id}${track.suffix || ''}`}
              className={className}
              style={style}
              aria-label={`Open ${node.label}${done ? ' (completed)' : ''}`}
              {...handlers}
            >
              {body}
            </Link>
          )
        })}
      </div>

      {/* The readout. A fixed slot rather than a tooltip: a tooltip would move
          under the pointer and cover the very edges it is describing, and a
          slot that is always there stops the figure jumping as you scan it. */}
      <div className="cmap-readout" aria-live="polite">
        {activeNode ? (
          <>
            <span className="cmap-readout-label">{activeNode.label}</span>
            <span className="cmap-readout-caption">{activeNode.caption}</span>
            <ul className="cmap-readout-links">
              {activeNode.orbit === 'inner' && (
                <li className="is-core">
                  <span className="cmap-readout-other">{core.label}</span>
                  directly about the level's central object
                </li>
              )}
              {links.map((link) => (
                <li key={link.id}>
                  <span className="cmap-readout-other">{link.other}</span>
                  {link.label}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <span className="cmap-readout-idle">
            Point at a topic to see what it connects to, or select one to open it.
          </span>
        )}
      </div>
    </figure>
  )
}
