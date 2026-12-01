import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './FromEnergyToADrug'

export default function FromEnergyToADrugPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
