import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './AlternatingTurns'

export default function AlternatingTurnsPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
