import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './ACircuitThatLearns'

export default function ACircuitThatLearnsPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
