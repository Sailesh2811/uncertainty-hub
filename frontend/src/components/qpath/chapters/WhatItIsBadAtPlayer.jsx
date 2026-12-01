import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './WhatItIsBadAt'

export default function WhatItIsBadAtPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
