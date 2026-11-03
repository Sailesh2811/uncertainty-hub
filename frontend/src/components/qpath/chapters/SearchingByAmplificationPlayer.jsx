import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './SearchingByAmplification'

export default function SearchingByAmplificationPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
