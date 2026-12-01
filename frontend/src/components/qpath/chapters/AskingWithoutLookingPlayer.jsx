import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './AskingWithoutLooking'

export default function AskingWithoutLookingPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
