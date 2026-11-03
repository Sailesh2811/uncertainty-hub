import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './WhatShorBreaks'

export default function WhatShorBreaksPlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
