import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './WhyItCannotBeCopied'

export default function WhyItCannotBeCopiedPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
