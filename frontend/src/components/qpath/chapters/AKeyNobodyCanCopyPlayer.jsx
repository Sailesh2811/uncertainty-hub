import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './AKeyNobodyCanCopy'

export default function AKeyNobodyCanCopyPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
