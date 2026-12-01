import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './TwoQubits'

export default function TwoQubitsPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
