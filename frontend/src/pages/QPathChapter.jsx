import { lazy, Suspense } from 'react'
import { Link, useParams } from 'react-router-dom'
import { chapterById } from '../lib/qpathChapters'
import './qpath-player.css'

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
}

export default function QPathChapter() {
  const { chapter: id } = useParams()
  const chapter = chapterById(id)
  const Player = chapter?.status === 'open' ? CHAPTER_LOADERS[id] : null

  if (!Player) {
    return (
      <div className="qph">
        <header className="qph-masthead">
          <p className="qph-eyebrow">Q-Path</p>
          <h1 className="qph-title">{chapter ? 'This chapter is not ready yet.' : 'There is no such chapter.'}</h1>
          <p className="qph-standfirst">
            <Link to="/path">Back to Q-Path</Link>
          </p>
        </header>
      </div>
    )
  }

  return (
    <Suspense fallback={<div className="qpc-loading" role="status">Loading the chapter</div>}>
      <Player chapter={chapter} />
    </Suspense>
  )
}
