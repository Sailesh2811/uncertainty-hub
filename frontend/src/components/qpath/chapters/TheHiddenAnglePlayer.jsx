import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './TheHiddenAngle'

export default function TheHiddenAnglePlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
