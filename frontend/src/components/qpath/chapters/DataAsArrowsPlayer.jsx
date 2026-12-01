import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './DataAsArrows'

export default function DataAsArrowsPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
