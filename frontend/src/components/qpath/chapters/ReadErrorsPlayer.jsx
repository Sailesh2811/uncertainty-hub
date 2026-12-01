import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './ReadErrors'

export default function ReadErrorsPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
