import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './WhatIsHonestlyFaster'

export default function WhatIsHonestlyFasterPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
