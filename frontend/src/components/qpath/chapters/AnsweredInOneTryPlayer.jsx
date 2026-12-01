import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './AnsweredInOneTry'

export default function AnsweredInOneTryPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
