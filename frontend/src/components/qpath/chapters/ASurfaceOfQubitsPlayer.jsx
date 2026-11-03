import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './ASurfaceOfQubits'

export default function ASurfaceOfQubitsPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
