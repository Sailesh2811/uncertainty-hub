import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './YourFirstProgram'

export default function YourFirstProgramPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
