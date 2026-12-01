import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './EveLeavesFingerprints'

export default function EveLeavesFingerprintsPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
