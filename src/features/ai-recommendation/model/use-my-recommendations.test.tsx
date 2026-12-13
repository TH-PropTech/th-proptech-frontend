import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  useMatchedApartmentIds,
  useMyRecommendations,
} from './use-my-recommendations'

const mocks = vi.hoisted(() => ({ getMyRecommendations: vi.fn() }))

vi.mock('../api/recommendation-api', () => ({
  recommendationApi: { getMyRecommendations: mocks.getMyRecommendations },
}))

function wrapper({ children }: { children: ReactNode }): ReactNode {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

describe('useMyRecommendations [uc_search_apartment]', () => {
  beforeEach(() => vi.clearAllMocks())

  it('does not call the API when disabled (guest)', () => {
    const { result } = renderHook(
      () => useMyRecommendations({ enabled: false }),
      { wrapper }
    )
    expect(mocks.getMyRecommendations).not.toHaveBeenCalled()
    expect(result.current).toEqual({ recommendations: null, isLoading: false })
  })

  it('returns recommendations with the requested limit', async () => {
    const data = { hasNeeds: true, relaxed: false, items: [] }
    mocks.getMyRecommendations.mockResolvedValue(data)
    const { result } = renderHook(
      () => useMyRecommendations({ enabled: true, limit: 12 }),
      { wrapper }
    )
    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.recommendations).toEqual(data))
    expect(mocks.getMyRecommendations).toHaveBeenCalledWith(12)
  })

  it('swallows errors and returns null', async () => {
    mocks.getMyRecommendations.mockRejectedValue(new Error('500'))
    const { result } = renderHook(
      () => useMyRecommendations({ enabled: true }),
      { wrapper }
    )
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.recommendations).toBeNull()
  })
})

describe('useMatchedApartmentIds [uc_search_apartment]', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns the ids of the top 12 recommendations', async () => {
    mocks.getMyRecommendations.mockResolvedValue({
      hasNeeds: true,
      relaxed: false,
      items: [{ id: 'a' }, { id: 'b' }],
    })
    const { result } = renderHook(() => useMatchedApartmentIds(true), {
      wrapper,
    })
    await waitFor(() => expect(result.current.has('a')).toBe(true))
    expect(result.current.has('b')).toBe(true)
    expect(mocks.getMyRecommendations).toHaveBeenCalledWith(12)
  })

  it('is empty when the request fails', async () => {
    mocks.getMyRecommendations.mockRejectedValue(new Error('500'))
    const { result } = renderHook(() => useMatchedApartmentIds(true), {
      wrapper,
    })
    await waitFor(() => expect(mocks.getMyRecommendations).toHaveBeenCalled())
    expect(result.current.size).toBe(0)
  })
})
