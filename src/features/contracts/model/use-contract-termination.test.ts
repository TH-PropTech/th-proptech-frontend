import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError } from '@/shared/api'
import {
  describeTerminationError,
  useContractTermination,
} from './use-contract-termination'

const api = vi.hoisted(() => ({
  getRequests: vi.fn(),
  getGrounds: vi.fn(),
  create: vi.fn(),
  accept: vi.fn(),
  reject: vi.fn(),
  cancel: vi.fn(),
  acknowledge: vi.fn(),
  object: vi.fn(),
}))

vi.mock('../api/termination', async importOriginal => ({
  ...(await importOriginal<typeof import('../api/termination')>()),
  getTerminationRequests: api.getRequests,
  getTerminationGrounds: api.getGrounds,
  createTerminationRequest: api.create,
  acceptTerminationRequest: api.accept,
  rejectTerminationRequest: api.reject,
  cancelTerminationRequest: api.cancel,
  acknowledgeTerminationRequest: api.acknowledge,
  objectTerminationRequest: api.object,
}))

const delivered = { _id: 'r1', status: 'delivered', documentHash: 'hash-r1' }
const closed = { _id: 'r0', status: 'rejected' }

describe('useContractTermination', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.getRequests.mockResolvedValue([])
    api.getGrounds.mockResolvedValue([])
    for (const k of [
      'create',
      'accept',
      'reject',
      'cancel',
      'acknowledge',
      'object',
    ] as const)
      api[k].mockResolvedValue({})
  })

  it('loads requests and finds the open one, ignoring closed requests', async () => {
    api.getRequests.mockResolvedValue([closed, delivered])
    const { result } = renderHook(() => useContractTermination('c1'))
    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.openRequest?._id).toBe('r1')
  })

  it('has no open request when the list is empty', async () => {
    const { result } = renderHook(() => useContractTermination('c1'))
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.openRequest).toBeNull()
    expect(result.current.loadError).toBeNull()
  })

  it('reports a load error', async () => {
    api.getRequests.mockRejectedValue(new Error('boom'))
    const { result } = renderHook(() => useContractTermination('c1'))
    await waitFor(() => expect(result.current.loadError).not.toBeNull())
    expect(result.current.isLoading).toBe(false)
  })

  it('runs actions, reloads and notifies; maps domain error codes', async () => {
    const onChanged = vi.fn()
    api.getRequests.mockResolvedValue([delivered])
    const { result } = renderHook(() => useContractTermination('c1', onChanged))
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    let ok = false
    await act(async () => {
      ok = await result.current.accept('r1')
    })
    expect(ok).toBe(true)
    expect(api.accept).toHaveBeenCalledWith('c1', 'r1', 'hash-r1')
    expect(api.getRequests).toHaveBeenCalledTimes(2)
    expect(onChanged).toHaveBeenCalledTimes(1)

    api.create.mockRejectedValueOnce(
      new ApiClientError('x', 409, {
        code: 'HTTP_409',
        message: 'x',
        details: { code: 'CONTRACT_TERMINATION_ALREADY_OPEN', message: 'x' },
      })
    )
    await act(async () => {
      ok = await result.current.create({
        mode: 'agreement',
        groundCode: 'MUTUAL',
        reason: 'r',
        effectiveDate: '2030-01-01',
        idempotencyKey: 'k',
        confirmSignature: true,
      })
    })
    expect(ok).toBe(false)
    expect(result.current.actionError).toMatch(/chưa hoàn tất/)
    expect(result.current.actionError).not.toMatch(/[A-Z]{3,}_[A-Z]/)
  })

  it('does not call accept when the request is not in the loaded list', async () => {
    const { result } = renderHook(() => useContractTermination('c1'))
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    let ok = true
    await act(async () => {
      ok = await result.current.accept('missing')
    })

    expect(ok).toBe(false)
    expect(api.accept).not.toHaveBeenCalled()
    expect(result.current.actionError).not.toBeNull()
  })

  it('falls back to a plain message for unknown errors', () => {
    expect(describeTerminationError(new Error('x'))).toMatch(/thử lại/)
    expect(
      describeTerminationError(
        new ApiClientError('bad', 400, {
          code: 'TERMINATION_EFFECTIVE_DATE_AFTER_END',
          message: 'x',
        } as never)
      )
    ).toMatch(/sau ngày hết hạn hợp đồng/)
  })
})
