/**
 * @vitest-environment jsdom
 *
 * The photon bench shows the numbers its guided experiments quote.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterEach } from 'vitest'
import { render, fireEvent, cleanup, within } from '@testing-library/react'
import PhotonBenchLab from './PhotonBenchLab.jsx'

const lesson = JSON.parse(readFileSync(join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'backend', 'content', 'hardware', 'photon_experiments_lab.json',
), 'utf8'))

afterEach(cleanup)

// Groups are found by aria-label rather than getByRole: guided experiment
// text may be typeset by KaTeX, and jsdom's <math> elements break the
// accessible-name walk getByRole does.
const group = (label) => document.querySelector(`[role="group"][aria-label="${label}"]`)
const press = (label, name) => fireEvent.click(within(group(label)).getByRole('button', { name }))
const fact = (k) => document.querySelector(`[data-fact="${k}"]`).textContent
const steps = (i) => lesson.guided_experiments[i].steps.join(' ')

describe('PhotonBenchLab', () => {
  it('experiment 1: calibrate the source, then the Grangier test', () => {
    render(<PhotonBenchLab lesson={lesson} />)
    press('Run', 'Run 1')
    press('Pump', '10 mW')
    expect(['n1', 'n2', 'nc', 'acc', 'car', 'etaH', 'etaI', 'rest'].map(fact))
      .toEqual(['250,921', '200,963', '50,047', '100.9', '495', '0.249', '0.199', '1.01 × 10⁶ /s'])
    expect(['nh', 'nha', 'nhb', 'nhab', 'alpha'].map(fact)).toEqual(['2,505,901', '250,896', '250,310', '86', '0.0034 ± 0.0004'])
    press('Pump', '100 mW')
    expect([fact('car'), fact('alpha')]).toEqual(['50', '0.0341 ± 0.0004'])
    for (const s of ['N1 250,921', 'N2 200,963', 'coincidences Nc 50,047', 'accidentals 100.9', 'CAR 495',
      'efficiency 0.249', 'efficiency 0.199', 'pair rate 1.01 × 10⁶ /s',
      'heralds 2,505,901', 'herald and A 250,896', 'herald and B 250,310', 'herald, A and B 86', 'α 0.0034 ± 0.0004',
      'CAR 50 and α 0.0341 ± 0.0004']) expect(steps(0)).toContain(s)
  })

  it('experiment 2: a Hong-Ou-Mandel dip', () => {
    render(<PhotonBenchLab lesson={lesson} />)
    press('Bench', 'HOM')
    press('Filter', '3 nm')
    press('Mismatch', '0°')
    expect(['base', 'min', 'vis', 'width', 'expected'].map(fact)).toEqual(['20,202', '52', '0.997', '137.5 µm', '136.5 µm'])
    press('Mismatch', '20°')
    expect([fact('min'), fact('vis')]).toEqual(['2,405', '0.881'])
    press('Mismatch', '45°')
    expect(fact('vis')).toBe('0.501')
    press('Mismatch', '0°')
    press('Filter', '10 nm')
    expect([fact('width'), fact('expected')]).toEqual(['41.4 µm', '40.9 µm'])
    for (const s of ['far from the dip 20,202, at the bottom 52, the visibility 0.997, the measured width 137.5 µm and the expected width 136.5 µm',
      'at the bottom 2,405 and the visibility 0.881', 'visibility 0.501', 'measured width 41.4 µm and the expected width 40.9 µm']) expect(steps(1)).toContain(s)
  })

  it('experiment 3: a Bell test with and without accidentals', () => {
    render(<PhotonBenchLab lesson={lesson} />)
    press('Bench', 'Bell')
    press('Visibility', '0.95')
    press('Accidentals', '0 /s')
    expect([fact('sraw'), fact('nraw'), fact('e1')]).toEqual(['2.675 ± 0.007', '90.8 σ', '0.670'])
    press('Accidentals', '300 /s')
    expect([fact('sraw'), fact('nraw'), fact('scor')]).toEqual(['2.055 ± 0.008', '7.3 σ', '2.672 ± 0.010'])
    press('Accidentals', '0 /s')
    press('Visibility', '0.70')
    expect([fact('sraw'), fact('nraw')]).toEqual(['1.966 ± 0.009', '−3.9 σ'])
    for (const s of ['raw 2.675 ± 0.007', '90.8 σ', 'raw 0.670', 'raw 2.055 ± 0.008', '7.3 σ', 'subtracted 2.672 ± 0.010',
      'raw 1.966 ± 0.009', '−3.9 σ']) expect(steps(2)).toContain(s)
  })

  it('draws the other benches, and a new run reseeds them', () => {
    render(<PhotonBenchLab lesson={lesson} />)
    press('Bench', 'Tomography')
    expect(['ftrue', 'flin', 'minlin', 'fclose', 'fmle'].map(fact)).toEqual(['0.9625', '0.9675', '−0.0244', '0.9535', '0.9660'])
    press('Bench', 'QRNG')
    press('Splitter', 't = 0.55')
    expect(['p', 'hmin', 'vn', 'toep'].map(fact)).toEqual(['0.4500', '0.8625', '4,934', '17,183'])
    press('Bench', 'BB84')
    press('Plate offset', '2°')
    expect(['clicks', 'sifted', 'errors', 'qber', 'secret'].map(fact)).toEqual(['19,161', '9,658', '47', '0.49%', '8,731'])
    press('Plate offset', '10°')
    expect(fact('secret')).toBe('none')
    press('Run', 'Run 2')
    expect(fact('clicks')).not.toBe('19,161')
  })
})
