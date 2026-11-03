import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './TheFlatLandscape'

export default function TheFlatLandscapePlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
