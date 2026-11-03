import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './TheLowestEnergyWins'

export default function TheLowestEnergyWinsPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
