import { useState } from 'react'

/**
 * Fig. — where teleportation actually turns up, which is mostly inside
 * computers rather than between cities.
 *
 * The popular framing is long distance: a state sent from here to there. That
 * use is real and it is the least common one. Teleportation is mainly a
 * component, and a reader who leaves this chapter thinking of it as a
 * transport protocol will not recognise it in the three places they meet it
 * next.
 *
 * Each row names a use, the resource it spends, and what it buys. Reading the
 * middle column down is the useful part: every one of them spends the same
 * thing, a shared pair and two classical bits, which is why entanglement gets
 * described as a currency rather than a phenomenon.
 */

const USES = [
  {
    id: 'link',
    label: 'A long link',
    where: 'Between two laboratories',
    spends: 'One pair, two bits',
    buys: 'A state arrives without a fragile qubit being carried down a fibre',
    note: 'The textbook use, and the rarest. It is worth doing when the state matters more than the latency: the pair can be distributed slowly and in advance, and only the two classical bits are needed at the moment of sending.',
  },
  {
    id: 'repeater',
    label: 'A repeater chain',
    where: 'Along a fibre, every few tens of kilometres',
    spends: 'One pair and two bits per hop',
    buys: 'Entanglement across a distance no single photon could survive',
    note: 'This is entanglement swapping from part 07, applied over and over. Photon loss in fibre is exponential in distance, so a direct pair over a thousand kilometres is hopeless while a chain of short ones is not.',
  },
  {
    id: 'chip',
    label: 'Moving a state on a chip',
    where: 'Inside one processor',
    spends: 'One pair and two bits, both local',
    buys: 'A state crosses the chip without a chain of SWAP gates',
    note: 'The Multi Qubit System lesson showed what routing costs: three CNOTs per SWAP and a two qubit error rate on each. Teleporting a state across a device can be cheaper and shallower than walking it, which is why fault tolerant architectures are full of it.',
  },
  {
    id: 'gate',
    label: 'Gate teleportation',
    where: 'Inside a fault tolerant computer',
    spends: 'A specially prepared state, plus the usual pair and bits',
    buys: 'A gate that is hard to protect, applied without ever performing it directly',
    note: 'The T gate is expensive under error correction. The trick is to prepare a special state offline, where mistakes can be checked and discarded, then teleport it into the computation. Much of the cost of a fault tolerant algorithm is preparing those states.',
  },
]

export default function TeleportUses() {
  const [pick, setPick] = useState('chip')
  const current = USES.find((u) => u.id === pick)

  return (
    <div className="fig8-panel fig-uses">
      <div className="fig8-chips" role="group" aria-label="Use">
        {USES.map((u) => (
          <button
            key={u.id}
            type="button"
            className={`fig8-chip${u.id === pick ? ' is-active' : ''}`}
            onClick={() => setPick(u.id)}
          >
            {u.label}
          </button>
        ))}
      </div>

      <table className="fig8-table fig-uses-table">
        <thead>
          <tr>
            <th scope="col">Use</th>
            <th scope="col">Where</th>
            <th scope="col">Spends</th>
            <th scope="col">Buys</th>
          </tr>
        </thead>
        <tbody>
          {USES.map((u) => (
            <tr
              key={u.id}
              className={u.id === pick ? 'is-current' : ''}
            >
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={u.id === pick} onClick={() => setPick(u.id)}>{u.label}</button>
              </th>
              <td>{u.where}</td>
              <td className="is-key">{u.spends}</td>
              <td>{u.buys}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig8-note">{current.note}</p>

      <p className="fig8-verdict is-on">
        Read the Spends column down. Every row pays in the same currency, a
        shared pair and two classical bits, and the differences are entirely in
        what is bought. That is the sense in which teleportation is a component
        rather than a destination.
      </p>
    </div>
  )
}
