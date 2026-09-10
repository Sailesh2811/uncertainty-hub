import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react'

/**
 * A month calendar of days the user showed up, with lessons completed marked
 * on the day they were finished.
 *
 * Two layers, deliberately distinguished rather than merged into one heat
 * value: a quiet fill for "was here" and a dot row for "finished something".
 * A single intensity scale would make a day of reading and a day of passing
 * three quizzes look like the same shade of the same thing.
 *
 * Days are UTC, matching how the server stores them — see
 * 006_completion_rules_and_activity.sql. Rendering them in local time would
 * shift a late-evening session onto the wrong square for anyone west of UTC.
 */

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/** YYYY-MM-DD for a UTC year/month/day, without going through local time. */
function isoDay(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/**
 * The cells of one month, padded so the 1st lands under the right weekday.
 * Monday-first, which is the convention for a study calendar.
 */
function monthGrid(year, month) {
  const first = new Date(Date.UTC(year, month, 1))
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  // getUTCDay() is Sunday-first; shift so Monday is 0.
  const lead = (first.getUTCDay() + 6) % 7

  const cells = Array.from({ length: lead }, () => null)
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({ day, iso: isoDay(year, month, day) })
  }
  return cells
}

export default function ActivityCalendar({
  days = [],
  completions = [],
  lessonTitles = {},
  streak = 0,
}) {
  const todayIso = new Date().toISOString().slice(0, 10)
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getUTCFullYear(), month: now.getUTCMonth() }
  })

  const activeDays = useMemo(() => new Set(days), [days])

  // Completions grouped by the day they happened, so a cell can show what was
  // finished without scanning the whole list per square.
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

  const cells = useMemo(
    () => monthGrid(cursor.year, cursor.month),
    [cursor.year, cursor.month],
  )

  function shift(by) {
    setCursor(prev => {
      const next = prev.month + by
      return {
        year: prev.year + Math.floor(next / 12),
        month: ((next % 12) + 12) % 12,
      }
    })
  }

  // Nothing to show past the current month, and no data before the account
  // existed — but the earliest bound is unknown here, so only the future is
  // closed off.
  const now = new Date()
  const atCurrentMonth =
    cursor.year === now.getUTCFullYear() && cursor.month === now.getUTCMonth()

  const monthCompletions = cells.reduce(
    (n, cell) => n + (cell ? (completedByDay.get(cell.iso)?.length || 0) : 0),
    0,
  )
  const monthActive = cells.reduce(
    (n, cell) => n + (cell && activeDays.has(cell.iso) ? 1 : 0),
    0,
  )

  return (
    <section className="dash-cal soft-panel" aria-label="Activity calendar">
      <header className="dash-cal-head">
        <div>
          <h3 className="dash-cal-title">
            {MONTHS[cursor.month]} {cursor.year}
          </h3>
          <p className="dash-cal-sub">
            {monthActive} {monthActive === 1 ? 'day' : 'days'} studied
            {monthCompletions > 0 && ` · ${monthCompletions} completed`}
          </p>
        </div>

        <div className="dash-cal-controls">
          {streak > 0 && (
            <span className="dash-streak" title="Consecutive days">
              <Flame size={13} />
              {streak} day{streak === 1 ? '' : 's'}
            </span>
          )}
          <button
            type="button"
            className="dash-cal-nav"
            onClick={() => shift(-1)}
            aria-label="Previous month"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            className="dash-cal-nav"
            onClick={() => shift(1)}
            disabled={atCurrentMonth}
            aria-label="Next month"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </header>

      <div className="dash-cal-grid" role="grid">
        {WEEKDAYS.map((label, i) => (
          // The letters repeat (T/T, S/S), so the index is the only stable key.
          <span key={`${label}-${i}`} className="dash-cal-weekday" aria-hidden="true">
            {label}
          </span>
        ))}

        {cells.map((cell, i) => {
          if (!cell) return <span key={`pad-${i}`} className="dash-cal-pad" />

          const finished = completedByDay.get(cell.iso) || []
          const wasHere = activeDays.has(cell.iso)
          const isToday = cell.iso === todayIso
          const isFuture = cell.iso > todayIso

          const names = finished
            .map(row => lessonTitles[row.lesson_id] || row.lesson_id)
            .join(', ')
          const label = isFuture
            ? cell.iso
            : [
                cell.iso,
                wasHere ? 'studied' : 'no activity',
                names && `completed ${names}`,
              ].filter(Boolean).join(' — ')

          return (
            <span
              key={cell.iso}
              role="gridcell"
              title={label}
              aria-label={label}
              className={[
                'dash-cal-day',
                wasHere && 'is-active',
                finished.length > 0 && 'has-completion',
                isToday && 'is-today',
                isFuture && 'is-future',
              ].filter(Boolean).join(' ')}
            >
              <span className="dash-cal-num">{cell.day}</span>
              {finished.length > 0 && (
                <span className="dash-cal-dots" aria-hidden="true">
                  {/* Three is the readable limit at this cell size; the count
                      lives in the tooltip for the rare busier day. */}
                  {finished.slice(0, 3).map((row, di) => (
                    <i key={`${row.lesson_id}-${di}`} className="dash-cal-dot" />
                  ))}
                </span>
              )}
            </span>
          )
        })}
      </div>

      <footer className="dash-cal-legend">
        <span className="dash-cal-key">
          <i className="dash-cal-swatch is-active" /> Studied
        </span>
        <span className="dash-cal-key">
          <i className="dash-cal-swatch has-completion" /> Lesson completed
        </span>
      </footer>
    </section>
  )
}
