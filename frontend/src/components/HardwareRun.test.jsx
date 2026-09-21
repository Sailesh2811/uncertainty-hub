// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyCircuit, placeNewGate } from '../lib/quantum/circuitModel.js'

const api = { status: vi.fn(), list: vi.fn(), submit: vi.fn() }
vi.mock('../lib/hardware.js', async (importOriginal) => ({
  ...(await importOriginal()),
  hardwareStatus: () => api.status(),
  listHardwareJobs: () => api.list(),
  submitHardwareJob: (...a) => api.submit(...a),
}))
vi.mock('../lib/useSessionUser.js', () => ({ useSessionUser: () => ({ id: 'u1' }) }))

const { default: HardwareRun } = await import('./HardwareRun.jsx')

const STATUS = { enabled: true, free_per_day: 1, extra_cost: 40, monthly_left: 99, max_qubits: 5, shots: 1024 }
const NOISE = { device: 'ibm_brisbane', channel: 'depolarizing', p1: 0.001, p2: 0.01, readout: 0.02 }
const today = new Date().toISOString()
const bell = placeNewGate(placeNewGate(emptyCircuit(2), 'H', 0, 0), 'CNOT', 0, 1)

afterEach(cleanup)
beforeEach(() => { api.status.mockResolvedValue(STATUS); api.list.mockResolvedValue([]); api.submit.mockReset() })

describe('HardwareRun', () => {
  it('renders nothing when the server has no IBM keys', async () => {
    api.status.mockResolvedValue({ enabled: false })
    const { container } = render(<HardwareRun circuit={bell} deviceNoise={NOISE} />)
    await waitFor(() => expect(api.status).toHaveBeenCalled())
    expect(container.innerHTML).toBe('')
  })

  it('asks for a device before offering a run, and refuses a circuit that is too wide', async () => {
    render(<HardwareRun circuit={bell} deviceNoise={null} />)
    expect(await screen.findByText(/Pick a device above/)).toBeTruthy()
    cleanup()
    render(<HardwareRun circuit={emptyCircuit(6)} deviceNoise={NOISE} />)
    expect(await screen.findByText(/up to 5 qubits/)).toBeTruthy()
  })

  it('submits the picked device with QASM and a frozen prediction, free today', async () => {
    const queued = { id: 'j1', device: 'ibm_brisbane', status: 'queued', created_at: today, shots: 1024 }
    api.submit.mockImplementation(async () => { api.list.mockResolvedValue([queued]); return queued })
    render(<HardwareRun circuit={bell} deviceNoise={NOISE} />)
    const go = await screen.findByRole('button', { name: /Run on ibm_brisbane/ })
    expect(go.textContent).toMatch(/free today/)
    fireEvent.click(go)
    await waitFor(() => expect(api.submit).toHaveBeenCalledTimes(1))
    const arg = api.submit.mock.calls[0][0]
    expect(arg.device).toBe('ibm_brisbane')
    expect(arg.qasm).toMatch(/OPENQASM 2.0/)
    expect(Object.values(arg.predicted).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6)
    await waitFor(() => expect(document.querySelector('.hw-note')?.textContent).toMatch(/is queued/))
  })

  it('prices the second run of the day and blocks while one is open', async () => {
    api.list.mockResolvedValue([{ id: 'j0', device: 'ibm_brisbane', status: 'done', created_at: today, shots: 1024, predicted: { '00': 0.5, '11': 0.5 }, counts: { '00': 500, '11': 524 }, credits_spent: 0 }])
    render(<HardwareRun circuit={bell} deviceNoise={NOISE} />)
    expect(await screen.findByText(/Predicted for ibm_brisbane/)).toBeTruthy()
    const go = screen.getByRole('button', { name: /Run on ibm_brisbane/ })
    expect(go.textContent).toMatch(/40 credits/)
    cleanup()
    api.list.mockResolvedValue([{ id: 'j2', device: 'ibm_brisbane', status: 'queued', created_at: today, shots: 1024 }])
    render(<HardwareRun circuit={bell} deviceNoise={NOISE} />)
    await waitFor(() => expect(document.querySelector('.hw-note')?.textContent).toMatch(/is queued/))
    expect(screen.queryByRole('button', { name: /Run on/ })).toBeNull()
  })

  it('shows the server sentence when a submit is refused', async () => {
    api.submit.mockRejectedValue({ response: { data: { detail: 'The site has used its real hardware time for this month.' } } })
    render(<HardwareRun circuit={bell} deviceNoise={NOISE} />)
    fireEvent.click(await screen.findByRole('button', { name: /Run on ibm_brisbane/ }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/used its real hardware time/)
  })
})
