import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './WhereItHelpsToday'

export default function WhereItHelpsTodayPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
