/**
 * Fig. - four single-photon detectors, in typical orders of magnitude.
 *
 * Ranges, not one device: they are the spreads quoted in Hadfield, Nature
 * Photonics 3, 696 (2009), and Eisaman, Fan, Migdall and Polyakov, Rev. Sci.
 * Instrum. 82, 071101 (2011), with superconducting nanowires updated to the
 * better devices reported since. A table on purpose: the reader compares
 * across a row and down a column.
 */

const ROWS = [
  { k: 'Silicon SPAD', eff: '50 to 70%, visible', dark: '10 to 1,000 per s', dead: '20 to 50 ns', jitter: '50 to 400 ps', temp: 'Room temperature or Peltier cooled' },
  { k: 'InGaAs SPAD', eff: '10 to 30% at 1550 nm', dark: '100 to 10,000 per s', dead: '1 to 10 µs', jitter: '100 to 300 ps', temp: 'About 220 to 250 K' },
  { k: 'Superconducting nanowire (SNSPD)', eff: '80 to 98%', dark: 'Below 1 to 100 per s', dead: '10 to 50 ns', jitter: '5 to 50 ps', temp: '1 to 3 K, a cryostat' },
  { k: 'Photomultiplier tube (PMT)', eff: '10 to 40%', dark: '10 to 1,000 per s', dead: 'About 10 ns', jitter: '100 to 300 ps', temp: 'Room temperature' },
]

export default function QdDetectors() {
  return (
    <div className="fig-nm-recap">
      <table>
        <thead>
          <tr>
            <th scope="col">Detector</th>
            <th scope="col">Efficiency η</th>
            <th scope="col">Dark counts</th>
            <th scope="col">Dead time</th>
            <th scope="col">Timing jitter</th>
            <th scope="col">Runs at</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.k}>
              <th scope="row">{r.k}</th>
              <td>{r.eff}</td>
              <td>{r.dark}</td>
              <td>{r.dead}</td>
              <td>{r.jitter}</td>
              <td>{r.temp}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
