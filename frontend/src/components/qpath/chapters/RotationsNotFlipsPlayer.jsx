import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './RotationsNotFlips'

export default function RotationsNotFlipsPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
