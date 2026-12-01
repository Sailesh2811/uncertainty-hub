import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './TheArrowShrinks'

export default function TheArrowShrinksPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
