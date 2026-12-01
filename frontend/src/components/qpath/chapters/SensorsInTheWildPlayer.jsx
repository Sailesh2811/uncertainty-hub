import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './SensorsInTheWild'

export default function SensorsInTheWildPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
