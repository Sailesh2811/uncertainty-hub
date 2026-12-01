import { lazy, Suspense } from 'react'
import { Link, useParams } from 'react-router-dom'
import { chapterById } from '../lib/qpathChapters'
import './qpath-player.css'
import { LoadingState } from '../components/ui/QubitLoader'

// One Q-Path chapter. Each chapter's steps are their own chunk, so opening
// chapter 1 never downloads chapter 5.
const CHAPTER_LOADERS = {
  'what-is-a-qubit': lazy(() => import('../components/qpath/chapters/WhatIsAQubitPlayer')),
  'gates-turn-the-arrow': lazy(() => import('../components/qpath/chapters/GatesTurnTheArrowPlayer')),
  interference: lazy(() => import('../components/qpath/chapters/InterferencePlayer')),
  'two-qubits': lazy(() => import('../components/qpath/chapters/TwoQubitsPlayer')),
  entanglement: lazy(() => import('../components/qpath/chapters/EntanglementPlayer')),
  'the-hidden-angle': lazy(() => import('../components/qpath/chapters/TheHiddenAnglePlayer')),
  'the-arrow-becomes-a-sphere': lazy(() => import('../components/qpath/chapters/TheArrowBecomesASpherePlayer')),
  'rotations-not-flips': lazy(() => import('../components/qpath/chapters/RotationsNotFlipsPlayer')),
  'measuring-sideways': lazy(() => import('../components/qpath/chapters/MeasuringSidewaysPlayer')),
  'four-shadows-then-eight': lazy(() => import('../components/qpath/chapters/FourShadowsThenEightPlayer')),
  'one-qubit-steers-another': lazy(() => import('../components/qpath/chapters/OneQubitSteersAnotherPlayer')),
  'why-it-cannot-be-copied': lazy(() => import('../components/qpath/chapters/WhyItCannotBeCopiedPlayer')),
  teleportation: lazy(() => import('../components/qpath/chapters/TeleportationPlayer')),
  'answered-in-one-try': lazy(() => import('../components/qpath/chapters/AnsweredInOneTryPlayer')),
  'searching-by-amplification': lazy(() => import('../components/qpath/chapters/SearchingByAmplificationPlayer')),
  'finding-a-rhythm': lazy(() => import('../components/qpath/chapters/FindingARhythmPlayer')),
  'what-it-is-bad-at': lazy(() => import('../components/qpath/chapters/WhatItIsBadAtPlayer')),
  'the-arrow-shrinks': lazy(() => import('../components/qpath/chapters/TheArrowShrinksPlayer')),
  'read-errors': lazy(() => import('../components/qpath/chapters/ReadErrorsPlayer')),
  'three-copies-vote': lazy(() => import('../components/qpath/chapters/ThreeCopiesVotePlayer')),
  'where-qubits-live': lazy(() => import('../components/qpath/chapters/WhereQubitsLivePlayer')),
  'your-first-circuit': lazy(() => import('../components/qpath/chapters/YourFirstCircuitPlayer')),
  'your-first-program': lazy(() => import('../components/qpath/chapters/YourFirstProgramPlayer')),
  'where-next': lazy(() => import('../components/qpath/chapters/WhereNextPlayer')),
  'data-as-arrows': lazy(() => import('../components/qpath/chapters/DataAsArrowsPlayer')),
  'a-circuit-that-learns': lazy(() => import('../components/qpath/chapters/ACircuitThatLearnsPlayer')),
  'how-alike-are-two-states': lazy(() => import('../components/qpath/chapters/HowAlikeAreTwoStatesPlayer')),
  'the-flat-landscape': lazy(() => import('../components/qpath/chapters/TheFlatLandscapePlayer')),
  'what-is-honestly-faster': lazy(() => import('../components/qpath/chapters/WhatIsHonestlyFasterPlayer')),
  'why-molecules-are-hard': lazy(() => import('../components/qpath/chapters/WhyMoleculesAreHardPlayer')),
  'orbitals-become-qubits': lazy(() => import('../components/qpath/chapters/OrbitalsBecomeQubitsPlayer')),
  'the-lowest-energy-wins': lazy(() => import('../components/qpath/chapters/TheLowestEnergyWinsPlayer')),
  'from-energy-to-a-drug': lazy(() => import('../components/qpath/chapters/FromEnergyToADrugPlayer')),
  'how-big-a-machine': lazy(() => import('../components/qpath/chapters/HowBigAMachinePlayer')),
  'a-clock-made-of-a-qubit': lazy(() => import('../components/qpath/chapters/AClockMadeOfAQubitPlayer')),
  'the-fringe-that-reads-a-field': lazy(() => import('../components/qpath/chapters/TheFringeThatReadsAFieldPlayer')),
  'noise-sets-the-limit': lazy(() => import('../components/qpath/chapters/NoiseSetsTheLimitPlayer')),
  'entangled-sensors': lazy(() => import('../components/qpath/chapters/EntangledSensorsPlayer')),
  'sensors-in-the-wild': lazy(() => import('../components/qpath/chapters/SensorsInTheWildPlayer')),
  'a-problem-as-a-landscape': lazy(() => import('../components/qpath/chapters/AProblemAsALandscapePlayer')),
  'a-choice-in-qubits': lazy(() => import('../components/qpath/chapters/AChoiceInQubitsPlayer')),
  'rolling-downhill-slowly': lazy(() => import('../components/qpath/chapters/RollingDownhillSlowlyPlayer')),
  'alternating-turns': lazy(() => import('../components/qpath/chapters/AlternatingTurnsPlayer')),
  'where-it-helps-today': lazy(() => import('../components/qpath/chapters/WhereItHelpsTodayPlayer')),
  'a-key-nobody-can-copy': lazy(() => import('../components/qpath/chapters/AKeyNobodyCanCopyPlayer')),
  'eve-leaves-fingerprints': lazy(() => import('../components/qpath/chapters/EveLeavesFingerprintsPlayer')),
  'entangled-keys': lazy(() => import('../components/qpath/chapters/EntangledKeysPlayer')),
  'what-shor-breaks': lazy(() => import('../components/qpath/chapters/WhatShorBreaksPlayer')),
  'locks-built-for-after': lazy(() => import('../components/qpath/chapters/LocksBuiltForAfterPlayer')),
  'two-kinds-of-mistake': lazy(() => import('../components/qpath/chapters/TwoKindsOfMistakePlayer')),
  'asking-without-looking': lazy(() => import('../components/qpath/chapters/AskingWithoutLookingPlayer')),
  'a-surface-of-qubits': lazy(() => import('../components/qpath/chapters/ASurfaceOfQubitsPlayer')),
  'the-threshold': lazy(() => import('../components/qpath/chapters/TheThresholdPlayer')),
  'the-cost-of-a-clean-qubit': lazy(() => import('../components/qpath/chapters/TheCostOfACleanQubitPlayer')),
}

export default function QPathChapter() {
  const { chapter: id } = useParams()
  const chapter = chapterById(id)
  const Player = chapter?.status === 'open' ? CHAPTER_LOADERS[id] : null

  if (!Player) {
    return (
      <div className="qph qph-plain">
        <header className="qph-masthead">
          <p className="qph-eyebrow">Explore</p>
          <h1 className="qph-title">{chapter ? 'This chapter is not ready yet.' : 'There is no such chapter.'}</h1>
          <p className="qph-standfirst">
            <Link to="/explore">Back to Explore</Link>
          </p>
        </header>
      </div>
    )
  }

  return (
    <Suspense fallback={<LoadingState className="qpc-loading" label="Loading the chapter" />}>
      <Player chapter={chapter} />
    </Suspense>
  )
}
