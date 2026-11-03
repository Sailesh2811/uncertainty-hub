import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './TheCostOfACleanQubit'

export default function TheCostOfACleanQubitPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
