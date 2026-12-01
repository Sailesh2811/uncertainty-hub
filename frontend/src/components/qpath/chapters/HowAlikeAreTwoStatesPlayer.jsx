import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './HowAlikeAreTwoStates'

export default function HowAlikeAreTwoStatesPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
