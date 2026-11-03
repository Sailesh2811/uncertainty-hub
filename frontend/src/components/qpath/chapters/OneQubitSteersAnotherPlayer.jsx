import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './OneQubitSteersAnother'

export default function OneQubitSteersAnotherPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
