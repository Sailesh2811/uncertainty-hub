import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './WhatIsAQubit'

export default function WhatIsAQubitPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
