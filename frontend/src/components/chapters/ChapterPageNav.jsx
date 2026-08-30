import { Link } from 'react-router-dom'
import { chapterPagePath } from './chapterPages.js'

/**
 * The strip of page chips at the top of a paginated chapter.
 *
 * Two jobs, and the second is the one that matters: it is a jump list, and it
 * is the answer to "how much of this is left?". A reader who can see that the
 * chapter is five pages and they are on the second one reads differently from
 * a reader facing an unbroken scroll of unknown length — that was the whole
 * complaint pagination is fixing, and a pager at the foot of the page alone
 * would not have fixed it.
 *
 * Pages already read are not marked: nothing here is tracked, and a chip
 * claiming "done" for a page someone skimmed on the way back from the lab
 * would be a progress indicator that lies. Completion is the knowledge check,
 * and it lives on the last page.
 */
export default function ChapterPageNav({ lessonId, pages, index }) {
  if (!pages || pages.length < 2) return null

  return (
    <nav className="chapter-pagenav" aria-label="Chapter pages">
      <p className="chapter-pagenav-label">
        Page <b>{index + 1}</b> of {pages.length}
      </p>
      <ol className="chapter-pagenav-list">
        {pages.map((page, i) => (
          <li key={page.slug}>
            <Link
              to={chapterPagePath(lessonId, page)}
              className={`chapter-pagenav-chip${i === index ? ' is-current' : ''}`}
              aria-current={i === index ? 'page' : undefined}
            >
              <span className="chapter-pagenav-num">{String(i + 1).padStart(2, '0')}</span>
              <span className="chapter-pagenav-text">{page.label}</span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  )
}
