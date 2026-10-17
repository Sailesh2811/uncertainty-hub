import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { AdminPageHeader } from '../../components/AdminLayout.jsx'
import {
  AdminCard,
  AdminError,
  AdminLoading,
  AdminTable,
  RateBar,
  StatRow,
  StatTile,
  TimeAgo,
} from '../../components/admin/AdminPrimitives.jsx'
import { useAdminResource } from '../../lib/useAdminResource.js'
import {
  count,
  fetchProjectReport,
  percent,
  rate,
  slugToTitle,
} from '../../lib/admin.js'

/**
 * Progress across the 24 guided projects.
 *
 * WHAT "BLOCKED" CAN AND CANNOT MEAN HERE, STATED ONCE SO THE TABLE DOES NOT
 * HAVE TO IMPLY IT. A project brief validates steps, and a validator that
 * refuses a step writes nothing at all: there is no failed-submission record
 * in the schema, because a failure has never been recorded. So this screen
 * cannot show failed submissions, and inventing a column for them would be a
 * column that is always zero.
 *
 * What it can show is the shape a stuck learner leaves behind: started the
 * project, got at least one step validated, and has not touched it in a
 * fortnight. That is the `stalled` column. It is a proxy and the caption says
 * so. `No steps validated` is the other half of the same question, and it
 * separates "could not get started" from "got stuck partway", which are
 * different problems with the same brief.
 */
export default function AdminProjects() {
  const resource = useAdminResource(fetchProjectReport, [])
  // Memoised for the same reason as in AdminLessons: `|| []` is a fresh array
  // each render, which would defeat the totals memo below.
  const projects = useMemo(() => resource.data?.projects || [], [resource.data])

  const totals = useMemo(() => {
    const learners = projects.reduce((sum, p) => sum + (p.learners || 0), 0)
    const completed = projects.reduce((sum, p) => sum + (p.completed || 0), 0)
    const stalled = projects.reduce((sum, p) => sum + (p.stalled || 0), 0)
    const untouched = projects.filter(p => !p.learners).length
    return { learners, completed, stalled, untouched }
  }, [projects])

  return (
    <>
      <AdminPageHeader
        title="Projects"
        blurb="Where learners are on each guided project, and where they stopped."
      />

      {resource.loading && <AdminLoading label="Loading the project report" />}
      {resource.error && <AdminError message={resource.error} onRetry={resource.reload} />}

      {resource.data && (
        <>
          <StatRow>
            <StatTile label="Projects" value={count(projects.length)} hint="On the roadmap" />
            <StatTile label="Project entries" value={count(totals.learners)}
              hint="One per learner per project opened" />
            <StatTile label="Completion rate" value={percent(rate(totals.completed, totals.learners))}
              hint={`${count(totals.completed)} finished`} />
            <StatTile
              label="Stalled learners"
              value={count(totals.stalled)}
              tone={totals.stalled ? 'warning' : 'neutral'}
              hint="Some steps validated, untouched 14+ days"
            />
            <StatTile
              label="Never opened"
              value={count(totals.untouched)}
              hint="Projects no learner has started"
            />
          </StatRow>

          {resource.data.orphans?.length > 0 && (
            <AdminCard title="Progress on projects that are not on the roadmap">
              <p className="admin-attention-note">
                These slugs appear in <span className="admin-mono">project_progress</span> but not in
                the roster. The roster is hand-written on both sides
                (<span className="admin-mono">Projects.jsx</span> and
                <span className="admin-mono"> project_index.py</span>), so a slug reaching here
                means one of them was renamed after learners had started.
              </p>
              <p className="admin-attention-ids">{resource.data.orphans.join(', ')}</p>
            </AdminCard>
          )}

          <AdminCard
            title="All projects"
            aside={<span className="admin-dim">Ordered as the Projects page orders them</span>}
          >
            <AdminTable
              head={
                <tr>
                  <th>Project</th>
                  <th className="admin-col-right">Learners</th>
                  <th>Completion</th>
                  <th className="admin-col-right">In progress</th>
                  <th className="admin-col-right">Stalled</th>
                  <th className="admin-col-right">No steps</th>
                  <th className="admin-col-right">Avg steps</th>
                  <th className="admin-col-right">Last</th>
                </tr>
              }
            >
              {projects.map(project => {
                const completion = rate(project.completed, project.learners)
                return (
                  <tr key={project.project_slug} className={project.learners ? '' : 'admin-row-quiet'}>
                    <td>
                      <Link className="admin-link" to={`/projects/${project.project_slug}`}>
                        {slugToTitle(project.project_slug)}
                      </Link>
                      <small className="admin-dim admin-mono admin-block">{project.project_slug}</small>
                    </td>
                    <td className="admin-col-right">{count(project.learners)}</td>
                    <td>
                      <span className="admin-rate-cell">
                        <RateBar value={completion} label={`${percent(completion)} completed`} />
                        <span className="admin-mono">{percent(completion)}</span>
                      </span>
                    </td>
                    <td className="admin-col-right">{count(project.in_progress)}</td>
                    <td className={`admin-col-right${project.stalled ? ' admin-warn' : ''}`}>
                      {count(project.stalled)}
                    </td>
                    <td className="admin-col-right">{count(project.no_steps_validated)}</td>
                    <td className="admin-col-right admin-mono">
                      {project.avg_steps_done === null || project.avg_steps_done === undefined
                        ? '·'
                        : Number(project.avg_steps_done).toFixed(1)}
                    </td>
                    <td className="admin-col-right admin-dim">
                      {project.learners ? <TimeAgo iso={project.last_activity_at} /> : 'Not opened yet'}
                    </td>
                  </tr>
                )
              })}
            </AdminTable>

            <p className="admin-footnote">
              Stalled means the learner validated at least one step and has not touched the project
              in fourteen days. There is no failed-submission count because a validator that refuses
              a step records nothing, so a failure never reaches the database.
            </p>
          </AdminCard>
        </>
      )}
    </>
  )
}
