import { createContext, useContext, useEffect } from 'react'

/*
 * How a bench tells the project page what the reader has done on it.
 *
 * A guide step such as "set a fault, press Run, watch certification fail" is
 * not a stage of the bench's rail, so the rail alone cannot say exactly when
 * it is finished. A bench that wants exact ticks names its own milestones:
 *
 *   useLabTasks({ ran: finished, 'fault-run': finished && faulty, attack: asked })
 *
 * and the brief points a step at one with `"done": "lab:fault-run"`
 * (lib/projectProgress.js, autoDoneSteps). The conditions are derived from the
 * bench's state, the way its coach line is, so they stay right when the
 * reader goes out of order. A milestone is reported the first time it holds
 * and is never taken back.
 *
 * Outside a project page (a test, a preview) there is no provider and the
 * hook does nothing.
 */
export const LabTasksContext = createContext(null)

export function useLabTasks(tasks) {
  const report = useContext(LabTasksContext)
  const reached = Object.keys(tasks).filter((k) => tasks[k]).sort().join(',')
  useEffect(() => {
    if (report && reached) report(reached.split(','))
  }, [report, reached])
}
