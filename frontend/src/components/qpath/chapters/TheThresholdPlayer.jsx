import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './TheThreshold'

export default function TheThresholdPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
