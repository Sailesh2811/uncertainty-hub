import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './FindingARhythm'

export default function FindingARhythmPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
