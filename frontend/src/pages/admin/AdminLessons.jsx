import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AdminPageHeader } from '../../components/AdminLayout.jsx'
import {
  AdminCard,
  AdminEmpty,
  AdminError,
  AdminLoading,
  AdminTable,
  Pill,
  RateBar,
  StatRow,
  StatTile,
  TimeAgo,
} from '../../components/admin/AdminPrimitives.jsx'
import { useAdminResource } from '../../lib/useAdminResource.js'
import {
  count,
  fetchLessonReport,
  groupByLevel,
  idToTitle,
  percent,
  rate,
} from '../../lib/admin.js'

const LEVEL_NAMES = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  hardware: 'Hardware',
  advance: 'Advanced',
  research: 'Research',
}

/**
 * Completion across the whole curriculum, one row per lesson.
 *
 * THE ROSTER IS THE LIST, NOT THE STATS. Every lesson in backend/content gets
 * a row even if nobody has ever finished it, because a lesson with zero
 * completions is the single most useful row on this screen and driving the
 * table off the stats view would be exactly the way to lose it.
 *
 * The research track is scored differently and the table says so rather than
 * printing a dash and leaving the operator to wonder. Those lessons have no
 * knowledge check at all: they complete on reading to the end, so they have no
 * pass rate to show and their completions are all of the "explored" kind.
 */
export default function AdminLessons() {
  const resource = useAdminResource(fetchLessonReport, [])
  const [level, setLevel] = useState('all')

  // Memoised, not just defaulted: `|| []` builds a new array on every render,
  // and every useMemo below would then recompute on every render for nothing.
  const lessons = useMemo(() => resource.data?.lessons || [], [resource.data])
  const levels = useMemo(() => resource.data?.levels || [], [resource.data])

  const groups = useMemo(() => {
    const all = groupByLevel(lessons, levels)
    return level === 'all' ? all : all.filter(group => group.level === level)
  }, [lessons, levels, level])

  const totals = useMemo(() => {
    const completions = lessons.reduce((sum, l) => sum + (l.completions || 0), 0)
    const attempts = lessons.reduce((sum, l) => sum + (l.quiz_attempts || 0), 0)
    const passes = lessons.reduce((sum, l) => sum + (l.quiz_passes || 0), 0)
    const untouched = lessons.filter(l => !l.completions).length
    return { completions, attempts, passes, untouched }
  }, [lessons])

  return (
    <>
      <AdminPageHeader
        title="Lessons"
        blurb="Completion and knowledge-check performance for every lesson in the curriculum."
      >
        <select
          className="admin-select"
          value={level}
          onChange={e => setLevel(e.target.value)}
          aria-label="Filter by track"
        >
          <option value="all">All tracks</option>
          {levels.map(name => (
            <option key={name} value={name}>{LEVEL_NAMES[name] || name}</option>
          ))}
        </select>
      </AdminPageHeader>

      {resource.loading && <AdminLoading label="Loading the lesson report" />}
      {resource.error && <AdminError message={resource.error} onRetry={resource.reload} />}

      {resource.data && (
        <>
          <StatRow>
            <StatTile label="Lessons" value={count(lessons.length)} hint="In the deployed curriculum" />
            <StatTile label="Total completions" value={count(totals.completions)}
              hint="Across every learner" />
            <StatTile label="Quiz pass rate" value={percent(rate(totals.passes, totals.attempts))}
              hint={`${count(totals.attempts)} attempts, pass mark 70%`} />
            <StatTile
              label="Never completed"
              value={count(totals.untouched)}
              tone={totals.untouched ? 'warning' : 'neutral'}
              hint="Lessons no learner has finished"
            />
          </StatRow>

          {resource.data.orphans?.length > 0 && (
            <AdminCard title="Progress on lessons that no longer exist">
              <p className="admin-attention-note">
                These lesson ids appear in <span className="admin-mono">lesson_progress</span> but
                match no file in <span className="admin-mono">backend/content</span>. That means a
                lesson was renamed or removed while learners still had progress on it. A lesson id
                is its content file name, so the fix is either restoring the file name or clearing
                the rows.
              </p>
              <p className="admin-attention-ids">{resource.data.orphans.join(', ')}</p>
            </AdminCard>
          )}

          {groups.map(group => (
            <AdminCard
              key={group.level}
              title={LEVEL_NAMES[group.level] || group.level}
              aside={<span className="admin-dim">{count(group.lessons.length)} lessons</span>}
            >
              {group.lessons.length === 0
                ? <AdminEmpty>No lesson in this track.</AdminEmpty>
                : <LessonRows lessons={group.lessons} isResearch={group.level === 'research'} />}
            </AdminCard>
          ))}
        </>
      )}
    </>
  )
}

function LessonRows({ lessons, isResearch }) {
  return (
    <AdminTable
      className="admin-table--fixed"
      head={
        <tr>
          <th>Lesson</th>
          <th className="admin-col-right">Completions</th>
          <th>{isResearch ? 'How it completes' : 'Quiz pass rate'}</th>
          <th className="admin-col-right">{isResearch ? <span className="sr-only">Attempts</span> : 'Attempts'}</th>
          <th className="admin-col-right" title="Mean questions right per attempt. Quizzes differ in length.">Avg correct</th>
          <th className="admin-col-right">Last</th>
        </tr>
      }
    >
      {lessons.map(lesson => {
        const passRate = rate(lesson.quiz_passes, lesson.quiz_attempts)
        return (
          <tr key={lesson.lesson_id} className={lesson.completions ? '' : 'admin-row-quiet'}>
            <td>
              <Link className="admin-link" to={`/lesson/${lesson.lesson_id}`}>
                {lesson.title || idToTitle(lesson.lesson_id)}
              </Link>
              <small className="admin-dim admin-mono admin-block">{lesson.lesson_id}</small>
            </td>
            <td className="admin-col-right">{count(lesson.completions)}</td>
            <td>
              {isResearch ? (
                <Pill tone="accent">read to the end</Pill>
              ) : (
                <span className="admin-rate-cell">
                  <RateBar value={passRate} label={`${percent(passRate)} pass rate`} />
                  <span className="admin-mono">{percent(passRate)}</span>
                </span>
              )}
            </td>
            <td className="admin-col-right">{isResearch ? '' : count(lesson.quiz_attempts)}</td>
            <td className="admin-col-right admin-mono">
              {/* avg_score is a mean of raw scores, not of percentages, and
                  quizzes differ in length — so it is printed as a count out of
                  nothing rather than dressed up as a rate it is not. */}
              {lesson.avg_score === null || lesson.avg_score === undefined
                ? '·'
                : Number(lesson.avg_score).toFixed(2)}
            </td>
            <td className="admin-col-right admin-dim">
              {lesson.completions ? <TimeAgo iso={lesson.last_completed_at} /> : 'No completions yet'}
            </td>
          </tr>
        )
      })}
    </AdminTable>
  )
}
