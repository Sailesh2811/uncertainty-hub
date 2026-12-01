import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './AProblemAsALandscape'

export default function AProblemAsALandscapePlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
