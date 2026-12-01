import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './FourShadowsThenEight'

export default function FourShadowsThenEightPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
