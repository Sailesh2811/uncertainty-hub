import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './TheFringeThatReadsAField'

export default function TheFringeThatReadsAFieldPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
