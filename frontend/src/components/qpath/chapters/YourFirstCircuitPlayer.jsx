import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './YourFirstCircuit'

export default function YourFirstCircuitPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
