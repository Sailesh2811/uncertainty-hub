import StatusMessage from '../ui/StatusMessage.jsx'

/**
 * Placeholder for the project submissions section (the other half of the
 * "Change in Assessments portal" ticket, built on its own branch with
 * migration 0023). That branch replaces this file whole; keep the path, the
 * default export and the no-props contract, which Assessment.jsx relies on.
 */
export default function ProjectSubmissions() {
  return (
    <StatusMessage kind="empty" title="Project submissions open soon." className="asmt-status">
      {' '}You will upload the files for a project here and see each submission you have sent.
    </StatusMessage>
  )
}
