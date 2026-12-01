import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './TwoKindsOfMistake'

export default function TwoKindsOfMistakePlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
