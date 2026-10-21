import { useMemo, useState } from 'react'

/**
 * Half a year of study on one strip: 26 week columns, Monday at the top.
 *
 * It replaced a month grid with paging arrows. A month showed at most four
 * weeks of a habit, so the one question a study calendar answers, "have I been
 * keeping this up", needed six clicks backwards. A strip answers it at a
 * glance and has nothing to page.
 *
 * Three levels, not a heat scale: absent, studied (opened the app), and
 * finished a lesson. A single intensity ramp would make a day of reading and a
 * day of passing three quizzes look like shades of the same thing.
 *
 * Days are UTC, matching how the server stores them (see
 * 006_completion_rules_and_activity.sql). Rendering them in local time would
 * shift a late-evening session onto the wrong square for anyone west of UTC.
 *
 * The cells are not 182 tab stops. The grid is one focusable control: arrow
 * keys move a selected day (a day left or right, a week up or down) and the
 * readout under the strip says what happened on it, in a live region.
 */

const WEEKS = 26
const DAY_MS = 86_400_000
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAY_ROWS = ['Mon', '', 'Wed', '', 'Fri', '', '']

const isoOf = ms => new Date(ms).toISOString().slice(0, 10)
const msOf = iso => new Date(`${iso}T00:00:00Z`).getTime()

function longDate(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC',
  })
}

/**
 * WEEKS columns of seven ISO days, ending with the week that holds today.
 * The trailing days of this week are in the grid but marked future.
 */
function buildWeeks(todayIso) {
  const todayMs = msOf(todayIso)
  const mondayOffset = (new Date(todayMs).getUTCDay() + 6) % 7
  const firstMonday = todayMs - mondayOffset * DAY_MS - (WEEKS - 1) * 7 * DAY_MS
  return Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => isoOf(firstMonday + (w * 7 + d) * DAY_MS)),
  )
}

export default function ActivityCalendar({
  days = [],
  completions = [],
  lessonTitles = {},
}) {
  const todayIso = new Date().toISOString().slice(0, 10)
  const [selected, setSelected] = useState(todayIso)

  const activeDays = useMemo(() => new Set(days), [days])

  const completedByDay = useMemo(() => {
    const map = new Map()
    for (const row of completions) {
      if (!row?.completed_at) continue
      const iso = String(row.completed_at).slice(0, 10)
      if (!map.has(iso)) map.set(iso, [])
      map.get(iso).push(row)
    }
    return map
  }, [completions])

  const weeks = useMemo(() => buildWeeks(todayIso), [todayIso])
  const firstIso = weeks[0][0]

  // A month label sits over the first column whose Monday falls in it, the
  // way a wall planner marks the change. The first column is labelled too,
  // unless the next month starts within two columns: a label is wider than
  // a column, so the two would print as "ApMay".
  const monthOf = (i) => Number(weeks[i][0].slice(5, 7)) - 1
  const monthLabels = weeks.map((week, i) => {
    const month = monthOf(i)
    if (i === 0) {
      const changesSoon = [1, 2].some(j => j < weeks.length && monthOf(j) !== month)
      return changesSoon ? '' : MONTHS[month]
    }
    return month !== monthOf(i - 1) ? MONTHS[month] : ''
  })

  // Figures for the window on screen, so they agree with the squares.
  let studied = 0
  let finished = 0
  let run = 0
  let bestRun = 0
  for (const week of weeks) {
    for (const iso of week) {
      if (iso > todayIso) continue
      const here = activeDays.has(iso) || completedByDay.has(iso)
      if (here) studied += 1
      finished += completedByDay.get(iso)?.length || 0
      run = here ? run + 1 : 0
      bestRun = Math.max(bestRun, run)
    }
  }

  function describe(iso) {
    if (iso > todayIso) return `${longDate(iso)}: still to come`
    const names = (completedByDay.get(iso) || [])
      .map(row => lessonTitles[row.lesson_id] || row.lesson_id)
    const here = activeDays.has(iso) || names.length > 0
    const head = iso === todayIso ? `Today, ${longDate(iso)}` : longDate(iso)
    if (names.length) return `${head}: completed ${names.join(', ')}`
    return `${head}: ${here ? 'studied' : 'no activity'}`
  }

  function move(byDays) {
    const next = isoOf(msOf(selected) + byDays * DAY_MS)
    if (next < firstIso || next > todayIso) return
    setSelected(next)
  }

  function onKeyDown(e) {
    const step = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key]
    if (step) {
      e.preventDefault()
      move(step)
    } else if (e.key === 'Home') {
      e.preventDefault()
      setSelected(firstIso)
    } else if (e.key === 'End') {
      e.preventDefault()
      setSelected(todayIso)
    }
  }

  // One handler for the whole strip rather than one per square.
  function pick(e) {
    const iso = e.target.closest?.('[data-iso]')?.dataset.iso
    if (iso && iso <= todayIso) setSelected(iso)
  }

  return (
    <div className="yr">
      <dl className="yr-figures">
        <div><dt>Days studied</dt><dd>{studied}</dd></div>
        <div><dt>Lessons completed</dt><dd>{finished}</dd></div>
        <div><dt>Longest run</dt><dd>{bestRun ? `${bestRun} ${bestRun === 1 ? 'day' : 'days'}` : '·'}</dd></div>
      </dl>

      <div className="yr-frame">
        <div className="yr-weekdays" aria-hidden="true">
          {WEEKDAY_ROWS.map((label, i) => <span key={i}>{label}</span>)}
        </div>

        <div className="yr-body">
          <div className="yr-months" aria-hidden="true">
            {monthLabels.map((label, i) => <span key={i}>{label}</span>)}
          </div>

          {/* One tab stop with a live readout. `group`, not `application`:
              the latter switched off a screen reader's reading keys for the
              whole widget. The readout follows a click or a key, not the
              mouse passing over, which re-announced on every square. */}
          <div
            className="yr-grid"
            role="group"
            tabIndex={0}
            aria-label="Study calendar, last 26 weeks. Arrow keys move between days."
            aria-describedby="yr-readout"
            onKeyDown={onKeyDown}
            onClick={pick}
          >
            {weeks.map(week => week.map(iso => {
              const done = completedByDay.get(iso)?.length || 0
              const here = activeDays.has(iso) || done > 0
              return (
                <span
                  key={iso}
                  data-iso={iso}
                  className={[
                    'yr-day',
                    iso > todayIso && 'is-future',
                    here && 'is-studied',
                    done > 0 && 'is-done',
                    iso === todayIso && 'is-today',
                    iso === selected && 'is-selected',
                  ].filter(Boolean).join(' ')}
                />
              )
            }))}
          </div>
        </div>
      </div>

      <div className="yr-foot">
        <p id="yr-readout" className="yr-readout" aria-live="polite">{describe(selected)}</p>
        <ul className="yr-legend" aria-label="Key">
          <li><i className="yr-day" /> No activity</li>
          <li><i className="yr-day is-studied" /> Studied</li>
          <li><i className="yr-day is-studied is-done" /> Lesson completed</li>
        </ul>
      </div>
    </div>
  )
}
