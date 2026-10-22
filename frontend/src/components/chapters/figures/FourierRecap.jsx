/**
 * Fig. - the chapter on one page, for the three chapters of the Fourier course.
 *
 * Each row is one claim the chapter made, what that claim rests on, and the
 * part where it was shown. It is a recap, not a quiz: the misconceptions were
 * corrected inline by each part's Trap, so they are not restated here. The
 * rows are written by the chapter that mounts this, because the chapter is
 * the one that knows what it argued.
 *
 * A list rather than a table, so a row reads as a sentence at phone width
 * instead of being squeezed into three columns.
 */
export default function FourierRecap({ rows, label = 'The chapter, claim by claim' }) {
  return (
    <ol className="fig-fourier-recap" aria-label={label}>
      {rows.map((row) => (
        <li key={row.part} className="fig-fourier-recap-row">
          <span className="fig-fourier-recap-part">Part {String(row.part).padStart(2, '0')}</span>
          <p className="fig-fourier-recap-claim">{row.claim}</p>
          <p className="fig-fourier-recap-basis">{row.basis}</p>
        </li>
      ))}
    </ol>
  )
}
