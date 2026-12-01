import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './AChoiceInQubits'

export default function AChoiceInQubitsPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
