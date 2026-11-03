import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './OrbitalsBecomeQubits'

export default function OrbitalsBecomeQubitsPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
