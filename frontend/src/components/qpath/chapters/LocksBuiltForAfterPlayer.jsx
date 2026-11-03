import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './LocksBuiltForAfter'

export default function LocksBuiltForAfterPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
