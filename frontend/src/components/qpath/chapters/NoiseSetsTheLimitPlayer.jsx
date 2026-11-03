import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './NoiseSetsTheLimit'

export default function NoiseSetsTheLimitPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
