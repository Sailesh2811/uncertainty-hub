import StepPlayer from '../player/StepPlayer'
import { FINALE, STEPS } from './ThreeCopiesVote'

export default function ThreeCopiesVotePlayer({ chapter }) {
  return <StepPlayer chapter={chapter} steps={STEPS} finale={FINALE} />
}
