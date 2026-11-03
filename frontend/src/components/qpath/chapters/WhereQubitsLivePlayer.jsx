import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './WhereQubitsLive'

export default function WhereQubitsLivePlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
