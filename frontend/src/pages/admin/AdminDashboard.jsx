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
  fetchOverview,
  fetchProjectReport,
  percent,
  rate,
  slugToTitle,
  stalledProjects,
  strugglingLessons,
} from '../../lib/admin.js'

/**
 * The portal's front page.
 *
 * It answers three questions in order, and the order is the argument: how big
 * is the platform, what happened lately, and what needs attention. The third
 * is the one an operator actually opened the portal for, so it is not buried
 * under the first two — but it means nothing without them, because "eleven
 * learners are stuck" reads differently at a hundred users than at a hundred
 * thousand.
 *
 * Three requests rather than one. The lesson and project reports are the same
 * payloads their own screens use, so opening one after this is a cache hit at
 * the HTTP layer, and a single fat /overview would have had to duplicate the
 * roster join both of them already do.
 */
export default function AdminDashboard() {
  const overview = useAdminResource(fetchOverview, [])
  const lessons = useAdminResource(fetchLessonReport, [])
  const projects = useAdminResource(fetchProjectReport, [])

  return (
    <>
      <AdminPageHeader
        title="Dashboard"
        blurb="Platform totals, recent activity, and where learners are getting stuck."
      />

      {overview.loading && <AdminLoading label="Loading platform totals" />}
      {overview.error && <AdminError message={overview.error} onRetry={overview.reload} />}
      {overview.data && <Totals data={overview.data} />}

      <div className="admin-grid-2">
        <AdminCard title="Needs attention">
          <Attention lessons={lessons} projects={projects} />
        </AdminCard>

        <AdminCard title="Recent activity">
          {overview.loading && <AdminLoading label="Loading activity" />}
          {overview.error && <AdminEmpty>Activity could not be loaded.</AdminEmpty>}
          {overview.data && <ActivityFeed items={overview.data.activity} />}
        </AdminCard>
      </div>
    </>
  )
}

function Totals({ data }) {
  const totals = data.totals || {}
  const catalogue = data.catalogue || {}

  // Completions per lesson in the catalogue, not per lesson anyone finished.
  // Dividing by lessons_touched would climb as the curriculum went unread.
  const perLesson = catalogue.lessons
    ? (totals.lesson_completions || 0) / catalogue.lessons
    : null

  return (
    <>
      <StatRow>
        <StatTile
          label="Total users"
          value={count(totals.total_users)}
          hint={`${count(totals.new_users_7d)} joined in the last 7 days, ${count(totals.pro_users)} on Pro`}
        />
        <StatTile
          label="Active users"
          value={count(totals.active_users_7d)}
          hint="Opened the app in the last 7 UTC days"
        />
        <StatTile
          label="Active this month"
          value={count(totals.active_users_30d)}
          hint="Opened the app in the last 30 UTC days"
        />
        <StatTile
          label="Lesson completions"
          value={count(totals.lesson_completions)}
          hint={`${count(totals.lesson_completions_7d)} in the last 7 days`}
        />
        <StatTile
          label="Projects completed"
          value={count(totals.projects_completed)}
          hint={`${count(totals.project_entries)} projects opened in total`}
        />
      </StatRow>

      <StatRow>
        <StatTile
          label="Quiz pass rate"
          value={percent(rate(totals.quiz_passes, totals.quiz_attempts))}
          hint={`${count(totals.quiz_attempts)} attempts, pass mark 70%`}
        />
        <StatTile
          label="Lessons reached"
          value={`${count(totals.lessons_touched)} / ${count(catalogue.lessons)}`}
          hint={
            perLesson === null
              ? 'Lessons with at least one completion'
              : `${perLesson.toFixed(1)} completions per lesson in the catalogue`
          }
        />
        <StatTile
          label="Assessment attempts"
          value={count(totals.assessment_attempts)}
          hint="Practice tests submitted"
        />
        <StatTile
          label="Published notes"
          value={count(totals.published_shares)}
          hint="Live share links, moderated under Content"
        />
        <StatTile
          label="Suspended"
          value={count(totals.suspended_users)}
          tone={totals.suspended_users ? 'warning' : 'neutral'}
          hint={`${count(totals.admin_users)} administrators`}
          to={totals.suspended_users ? '/admin/users?status=suspended' : undefined}
          toLabel="See suspended accounts"
        />
      </StatRow>
    </>
  )
}

/**
 * The two lists an operator can act on: lessons people fail, and projects
 * people abandon.
 *
 * Both have a floor before they say anything. A lesson needs five quiz
 * attempts before a pass rate is a signal rather than one person's bad
 * afternoon, and a project has to have a stalled learner at all. When neither
 * clears the floor the panel says so plainly, because an empty list here could
 * otherwise be read as a failed fetch.
 */
function Attention({ lessons, projects }) {
  if (lessons.loading || projects.loading) return <AdminLoading label="Checking the curriculum" />
  if (lessons.error) return <AdminError message={lessons.error} onRetry={lessons.reload} />
  if (projects.error) return <AdminError message={projects.error} onRetry={projects.reload} />

  const struggling = strugglingLessons(lessons.data?.lessons)
  const stalled = stalledProjects(projects.data?.projects)
  const orphans = [...(lessons.data?.orphans || []), ...(projects.data?.orphans || [])]

  if (!struggling.length && !stalled.length && !orphans.length) {
    return (
      <AdminEmpty>
        Nothing is flagged. No lesson with five or more quiz attempts is failing,
        and no project has a learner stalled for a fortnight.
      </AdminEmpty>
    )
  }

  return (
    <div className="admin-attention">
      {struggling.length > 0 && (
        <div className="admin-attention-block">
          <p className="admin-attention-label">
            Lowest quiz pass rates <Link to="/admin/lessons">All lessons</Link>
          </p>
          <ul className="admin-attention-list">
            {struggling.map(lesson => (
              <li key={lesson.lesson_id}>
                <span className="admin-attention-name">{lesson.title}</span>
                <RateBar value={lesson.passRate} label={`${percent(lesson.passRate)} pass rate`} />
                <span className="admin-attention-value">
                  {percent(lesson.passRate)}
                  <small>{count(lesson.quiz_attempts)} attempts</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {stalled.length > 0 && (
        <div className="admin-attention-block">
          <p className="admin-attention-label">
            Stalled projects <Link to="/admin/projects">All projects</Link>
          </p>
          <p className="admin-footnote">
            A step validated, then untouched for 14 days. There is no failed-submission count.
          </p>
          <ul className="admin-attention-list">
            {stalled.map(project => (
              <li key={project.project_slug}>
                <span className="admin-attention-name">{slugToTitle(project.project_slug)}</span>
                <span className="admin-attention-value">
                  {count(project.stalled)} stalled
                  <small>of {count(project.learners)} learners</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {orphans.length > 0 && (
        <div className="admin-attention-block">
          <p className="admin-attention-label">Progress on content that no longer exists</p>
          <p className="admin-attention-note">
            {orphans.length} id{orphans.length === 1 ? '' : 's'} in the database
            match no lesson or project in the repository. That is content renamed
            or removed with progress rows still pointing at it.
          </p>
          <p className="admin-attention-ids">{orphans.join(', ')}</p>
        </div>
      )}
    </div>
  )
}

const ACTIVITY_COPY = {
  lesson_completed: { verb: 'completed', tone: 'success' },
  project_progress: { verb: 'worked on', tone: 'accent' },
  signup: { verb: 'joined', tone: 'neutral' },
}

function ActivityFeed({ items }) {
  if (!items || !items.length) {
    return <AdminEmpty>Nothing has happened on the platform yet.</AdminEmpty>
  }

  return (
    <AdminTable
      head={
        <tr>
          <th>Event</th>
          <th>Who</th>
          <th className="admin-col-right">When</th>
        </tr>
      }
    >
      {items.map((item, index) => {
        const copy = ACTIVITY_COPY[item.kind] || { verb: item.kind, tone: 'neutral' }
        return (
          <tr key={`${item.kind}-${item.user_id}-${item.at}-${index}`}>
            <td>
              <Pill tone={copy.tone}>{copy.verb}</Pill>
              {/* Under the pill rather than beside it, so a long ref wraps as
                  one line of its own. A signup's ref is a name, not an id. */}
              <span className={`admin-block${item.kind === 'signup' ? '' : ' admin-mono'}`}>
                {item.ref}
                {item.detail && <small className="admin-dim"> · {item.detail}</small>}
              </span>
            </td>
            <td>
              {/* The feed carries a uid and no name: it is assembled from
                  three tables and joining each back to profiles for a label
                  would be three more queries for a column nobody sorts by.
                  The link is what turns the uid into a person. */}
              <Link className="admin-mono admin-link" to={`/admin/users/${item.user_id}`}>
                {String(item.user_id).slice(0, 8)}
              </Link>
            </td>
            <td className="admin-col-right admin-dim"><TimeAgo iso={item.at} /></td>
          </tr>
        )
      })}
    </AdminTable>
  )
}
