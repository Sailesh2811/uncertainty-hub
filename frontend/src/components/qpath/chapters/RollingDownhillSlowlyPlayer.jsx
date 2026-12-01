import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './RollingDownhillSlowly'

export default function RollingDownhillSlowlyPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
