import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './WhereNext'

export default function WhereNextPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
