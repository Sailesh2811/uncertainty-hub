import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './HowBigAMachine'

export default function HowBigAMachinePlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
