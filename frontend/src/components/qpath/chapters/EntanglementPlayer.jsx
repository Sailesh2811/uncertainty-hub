import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './Entanglement'

export default function EntanglementPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
