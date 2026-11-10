import { render, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SafetyReportsView } from './safety-reports-view'

const mocks = vi.hoisted(() => ({
  getModerationQueue: vi.fn(),
  error: vi.fn(),
}))

vi.mock('@/features/safety-reports', () => ({
  getModerationQueue: mocks.getModerationQueue,
  updateReportStatus: vi.fn(),
}))
vi.mock('@/shared/ui/app-toast', () => ({
  appToast: { error: mocks.error, success: vi.fn() },
}))

describe('staff trust operations', () => {
  beforeEach(() => vi.clearAllMocks())

  it('uses the custom toast when the safety queue cannot load', async () => {
    mocks.getModerationQueue.mockRejectedValue(new Error('queue unavailable'))
    render(<SafetyReportsView />)
    await waitFor(() =>
      expect(mocks.error).toHaveBeenCalledWith('queue unavailable')
    )
  })
})
