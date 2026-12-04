import { Link } from 'react-router-dom'
import { ArrowRight, Lock } from 'lucide-react'
import './Shelf.css'

/**
 * A short row of cards for things that live beside a section rather than in
 * it: the 3D labs on Learn, the tools on Projects (2026-11-06, when their
 * tabs went). Each card is one link; `more` links to the full page.
 *
 * items: [{ key, to, name, tag, summary, icon?, locked? }]
 */
export default function Shelf({ id, title, blurb, items, more }) {
  const titleId = `${id}-title`
  return (
    <section id={id} className="shelf" aria-labelledby={titleId}>
      <div className="shelf-head">
        <div>
          <h2 id={titleId} className="shelf-title">{title}</h2>
          {blurb && <p className="shelf-blurb">{blurb}</p>}
        </div>
        {more && (
          <Link to={more.to} className="redirect-link">
            {more.label} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>
      <ul className="shelf-grid">
        {items.map((item) => {
          const Icon = item.icon
          return (
            <li key={item.key}>
              <Link to={item.to} className={`shelf-card${item.locked ? ' is-locked' : ''}`}>
                <span className="shelf-card-top">
                  {Icon && <Icon size={18} aria-hidden="true" />}
                  <span className="shelf-tag">{item.tag}</span>
                  {item.locked && (
                    <span className="shelf-lock">
                      <Lock size={12} aria-hidden="true" /> Locked
                    </span>
                  )}
                </span>
                <span className="shelf-name">{item.name}</span>
                <span className="shelf-summary">{item.summary}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
