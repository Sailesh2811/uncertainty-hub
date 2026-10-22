/**
 * Fig. - the chapter on one page, for the three chapters of the Oracles and
 * Search course (Deutsch-Jozsa, Grover, quantum walks).
 *
 * Each row is one claim the chapter made, what that claim rests on, and the
 * part where it was shown. It is a recap, not a quiz: the misconceptions were
 * corrected inline by each part's Trap, so they are not restated here. The
 * rows are written by the chapter that mounts this, because the chapter is
 * the one that knows what it argued. Plain strings only.
 *
 * A list rather than a table, so a row reads as a sentence at phone width
 * instead of being squeezed into three columns.
 */
export default function SearchRecap({ rows, label = 'The chapter, claim by claim' }) {
  return (
    <ol className="fig-search-recap" aria-label={label}>
      {rows.map((row) => (
        <li key={row.part} className="fig-search-recap-row">
          <span className="fig-search-recap-part">Part {String(row.part).padStart(2, '0')}</span>
          <p className="fig-search-recap-claim">{row.claim}</p>
          <p className="fig-search-recap-basis">{row.basis}</p>
        </li>
      ))}
    </ol>
  )
}
