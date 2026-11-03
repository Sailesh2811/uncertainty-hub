import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './AClockMadeOfAQubit'

export default function AClockMadeOfAQubitPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
