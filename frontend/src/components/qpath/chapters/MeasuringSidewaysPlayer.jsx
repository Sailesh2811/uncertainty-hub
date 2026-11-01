import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './MeasuringSideways'

export default function MeasuringSidewaysPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
