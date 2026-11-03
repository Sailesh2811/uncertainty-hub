import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './EntangledKeys'

export default function EntangledKeysPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
