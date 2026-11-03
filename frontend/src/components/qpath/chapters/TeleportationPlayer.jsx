import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './Teleportation'

export default function TeleportationPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
