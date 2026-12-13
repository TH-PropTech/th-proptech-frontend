import { describe, expect, it } from 'vitest'
import { canReportReturned, getReturnNoticeState } from './move-out-gates'

// 12/03/2030 10:00 giờ Việt Nam.
const NOW = Date.parse('2030-03-12T03:00:00.000Z')
const TERMINATED = {
  contractStatus: 'terminated',
  terminationRequestId: 'req-1',
  handoverStatus: null,
}

describe('getReturnNoticeState', () => {
  it('flags an overdue return the day after the effective date', () => {
    expect(
      getReturnNoticeState({
        ...TERMINATED,
        terminationEffectiveAt: '2030-03-10T17:00:00.000Z',
        now: NOW,
      })
    ).toBe('return-overdue')
  })

  it('is quiet on the effective date itself', () => {
    expect(
      getReturnNoticeState({
        ...TERMINATED,
        terminationEffectiveAt: '2030-03-11T17:00:00.000Z',
        now: NOW,
      })
    ).toBeNull()
  })

  it('waits for the landlord record until the deadline, then flags it overdue', () => {
    const returnNotice = { recordDueAt: '2030-03-14T03:00:00.000Z' }
    expect(
      getReturnNoticeState({ ...TERMINATED, returnNotice, now: NOW })
    ).toBe('awaiting-record')
    expect(
      getReturnNoticeState({
        ...TERMINATED,
        returnNotice,
        now: Date.parse('2030-03-15T00:00:00.000Z'),
      })
    ).toBe('record-overdue')
  })

  it('shows nothing once a handover exists or while its status is unknown', () => {
    const input = {
      ...TERMINATED,
      terminationEffectiveAt: '2030-03-01T00:00:00.000Z',
      now: NOW,
    }
    expect(
      getReturnNoticeState({ ...input, handoverStatus: 'recorded' })
    ).toBeNull()
    expect(
      getReturnNoticeState({ ...input, handoverStatus: undefined })
    ).toBeNull()
  })

  it('does not flag a contract terminated by staff without a request', () => {
    expect(
      getReturnNoticeState({
        ...TERMINATED,
        terminationRequestId: null,
        terminationEffectiveAt: '2030-03-01T00:00:00.000Z',
        now: NOW,
      })
    ).toBeNull()
  })
})

describe('canReportReturned', () => {
  it('allows a terminated contract or an active one with a termination notice', () => {
    expect(canReportReturned(TERMINATED)).toBe(true)
    expect(canReportReturned({ ...TERMINATED, contractStatus: 'active' })).toBe(
      true
    )
  })

  it('blocks an active contract without a notice, a reported return or a recorded handover', () => {
    expect(
      canReportReturned({
        contractStatus: 'active',
        terminationRequestId: null,
        handoverStatus: null,
      })
    ).toBe(false)
    expect(
      canReportReturned({
        ...TERMINATED,
        returnNotice: { recordDueAt: '2030-03-14T03:00:00.000Z' },
      })
    ).toBe(false)
    expect(
      canReportReturned({ ...TERMINATED, handoverStatus: 'recorded' })
    ).toBe(false)
  })
})
