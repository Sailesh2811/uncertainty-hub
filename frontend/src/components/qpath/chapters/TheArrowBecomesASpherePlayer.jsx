import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './TheArrowBecomesASphere'

export default function TheArrowBecomesASpherePlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
