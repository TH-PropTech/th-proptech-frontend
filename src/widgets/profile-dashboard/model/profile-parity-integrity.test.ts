import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { formatDate } from '../lib/format-date'
import { useSessions } from './use-sessions'
import { useNotificationPreferences } from './use-notification-preferences'
import { useProfileMaintenance } from './use-profile-maintenance'
import { progressFlags } from './landlord-portfolio'
import parityFixtures from '../profile-parity.fixtures.json'
import { apiClient } from '@/shared/api/api-client'
import type { ContractItem } from '@/features/contracts'

vi.mock('@/shared/api/api-client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    patch: vi.fn(),
  },
  ApiClientError: class extends Error {
    constructor(
      message: string,
      readonly status: number,
      readonly body: unknown
    ) {
      super(message)
    }
  },
}))

describe('Task 2.8 & 2.12: formatDate', () => {
  it('formats ISO date to dd/MM/yyyy in Asia/Ho_Chi_Minh timezone', () => {
    // 2026-10-28T00:00:00.000Z is 07:00 AM on 28/10/2026 in Vietnam
    expect(formatDate('2026-10-28T00:00:00.000Z')).toBe('28/10/2026')
    // 2026-10-27T18:00:00.000Z is 01:00 AM on 28/10/2026 in Vietnam
    expect(formatDate('2026-10-27T18:00:00.000Z')).toBe('28/10/2026')
  })

  it('returns — for null, undefined, empty string or invalid dates', () => {
    expect(formatDate(null)).toBe('—')
    expect(formatDate(undefined)).toBe('—')
    expect(formatDate('')).toBe('—')
    expect(formatDate('not-a-date')).toBe('—')
  })
})

describe('Task 2.5 & 2.12: useSessions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fetches sessions and sets ready status on success', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      items: [
        {
          id: 'sess-1',
          deviceLabel: 'Chrome trên Windows',
          ipMasked: '14.161.42.xxx',
          lastActiveAt: '2026-10-28T09:00:00Z',
          isCurrent: true,
        },
        {
          id: 'sess-2',
          deviceLabel: 'Safari trên iPhone',
          ipMasked: '113.190.23.xxx',
          lastActiveAt: '2026-10-27T10:00:00Z',
          isCurrent: false,
        },
      ],
    })

    const { result } = renderHook(() => useSessions())
    expect(result.current.status).toBe('loading')

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    expect(result.current.status).toBe('ready')
    expect(result.current.sessions).toHaveLength(2)
    expect(result.current.sessions[0]?.isCurrent).toBe(true)
  })

  it('revokes non-current session via DELETE API and removes from list', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      items: [
        {
          id: 'sess-1',
          deviceLabel: 'Chrome trên Windows',
          ipMasked: '14.161.42.xxx',
          lastActiveAt: '2026-10-28T09:00:00Z',
          isCurrent: true,
        },
        {
          id: 'sess-2',
          deviceLabel: 'Safari trên iPhone',
          ipMasked: '113.190.23.xxx',
          lastActiveAt: '2026-10-27T10:00:00Z',
          isCurrent: false,
        },
      ],
    })
    vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined)

    const { result } = renderHook(() => useSessions())
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    await act(async () => {
      await result.current.revokeSession('sess-2')
    })

    expect(apiClient.delete).toHaveBeenCalledWith('/users/me/sessions/sess-2')
    expect(result.current.sessions).toHaveLength(1)
    expect(result.current.sessions[0]?.id).toBe('sess-1')
  })

  it('handles fetch error and allows retry', async () => {
    vi.mocked(apiClient.get).mockRejectedValueOnce(new Error('Network error'))

    const { result } = renderHook(() => useSessions())
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    expect(result.current.status).toBe('error')

    // Retry
    vi.mocked(apiClient.get).mockResolvedValueOnce({ items: [] })
    await act(async () => {
      result.current.retry()
    })

    expect(result.current.status).toBe('ready')
    expect(result.current.sessions).toEqual([])
  })
})

describe('Task 2.5 & 2.12: useNotificationPreferences optimistic update & rollback', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads notification preferences on mount', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({ email: true, push: false })

    const { result } = renderHook(() => useNotificationPreferences())
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    expect(result.current.preferences).toEqual({ email: true, push: false })
  })

  it('optimistically updates preference and stays on success', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({ email: true, push: true })
    vi.mocked(apiClient.put).mockResolvedValueOnce(undefined)

    const { result } = renderHook(() => useNotificationPreferences())
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    await act(async () => {
      await result.current.togglePreference('email')
    })

    expect(result.current.preferences.email).toBe(false)
    expect(apiClient.put).toHaveBeenCalledWith(
      '/users/me/notification-preferences',
      { email: false, push: true }
    )
  })

  it('rolls back preference on network or server error', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({ email: true, push: true })
    vi.mocked(apiClient.put).mockRejectedValueOnce(new Error('Server error'))

    const { result } = renderHook(() => useNotificationPreferences())
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    await act(async () => {
      await result.current.togglePreference('push')
    })

    // Rollback to original true
    expect(result.current.preferences.push).toBe(true)
  })
})

describe('Task 2.4 & 2.12: useProfileMaintenance 3 states', () => {
  it('initializes with ready status and empty tickets array', () => {
    const { result } = renderHook(() => useProfileMaintenance())

    expect(result.current.status).toBe('ready')
    expect(result.current.maintenanceTickets).toEqual([])
  })

  it('submits a new ticket and creates pending ticket', () => {
    const { result } = renderHook(() => useProfileMaintenance())

    act(() => {
      result.current.setNewTicketTitle('Hỏng vòi sen')
      result.current.setNewTicketDesc('Vòi sen nhà tắm bị rò nước')
    })

    act(() => {
      const fakeEvent = {
        preventDefault: vi.fn(),
      } as unknown as React.FormEvent
      result.current.handleNewMaintenanceTicket(fakeEvent)
    })

    expect(result.current.maintenanceTickets).toHaveLength(1)
    expect(result.current.maintenanceTickets[0]?.title).toBe('Hỏng vòi sen')
    expect(result.current.maintenanceTickets[0]?.status).toBe('pending')
  })

  it('approves ticket and moves it to processing', () => {
    const { result } = renderHook(() => useProfileMaintenance())

    act(() => {
      result.current.setNewTicketTitle('Sự cố điện')
      result.current.setNewTicketDesc('Chập cầu dao')
    })
    act(() => {
      result.current.handleNewMaintenanceTicket({
        preventDefault: vi.fn(),
      } as unknown as React.FormEvent)
    })

    const ticketId = result.current.maintenanceTickets[0]?.id || ''
    act(() => {
      result.current.handleApproveTicket(ticketId)
    })

    expect(result.current.maintenanceTickets[0]?.status).toBe('processing')
  })
})

describe('Decision D2: Parity Fixtures Cross-Verification', () => {
  function computeProgress(contract: ContractItem): number {
    const flags = progressFlags(contract)
    if (flags.leaseTerminated || flags.handoverSigned) return 100
    if (flags.firstMonthPaid) return 80
    if (flags.contractSigned) return 60
    if (flags.depositPaid) return 40
    return 20
  }

  for (const scenario of parityFixtures.scenarios) {
    it(`verifies parity for scenario: ${scenario.id} (${scenario.description})`, () => {
      const contract = scenario.contract as unknown as ContractItem

      // 1. Progress percent parity
      const progress = computeProgress(contract)
      expect(progress).toBe(scenario.expected.progressPercent)
    })
  }
})
