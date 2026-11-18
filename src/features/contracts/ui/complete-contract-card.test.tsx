import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CompleteContractCard } from './complete-contract-card'
import * as api from '../api/contracts-api'

vi.mock('../api/contracts-api', () => ({ completeContract: vi.fn() }))

describe('CompleteContractCard', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lets the landlord complete the contract', async () => {
    vi.mocked(api.completeContract).mockResolvedValue({} as never)
    const onCompleted = vi.fn()
    render(
      <CompleteContractCard
        contractId="c1"
        isLandlord
        onCompleted={onCompleted}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: /Kết thúc hợp đồng/ }))
    await waitFor(() => expect(onCompleted).toHaveBeenCalled())
    expect(api.completeContract).toHaveBeenCalledWith('c1')
  })

  it('shows no button to the tenant', () => {
    render(
      <CompleteContractCard
        contractId="c1"
        isLandlord={false}
        onCompleted={vi.fn()}
      />
    )
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByText(/Chờ chủ nhà kết thúc hợp đồng/)).toBeDefined()
  })

  it('shows the server error', async () => {
    vi.mocked(api.completeContract).mockRejectedValue(new Error('x'))
    render(
      <CompleteContractCard contractId="c1" isLandlord onCompleted={vi.fn()} />
    )
    fireEvent.click(screen.getByRole('button', { name: /Kết thúc hợp đồng/ }))
    expect((await screen.findByRole('alert')).textContent).toMatch(
      /Không kết thúc được hợp đồng/
    )
  })
})
