import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../api/move-out-api'
import {
  BANNED_TERMS,
  INTERNAL_CODE,
  makeHandover,
  makeStatement,
} from '../test-fixtures/move-out.fixtures'
import { toMoveOutGates } from '../lib/move-out-gates'
import { MoveOutPanel } from './move-out-panel'

vi.mock('../api/move-out-api', () => ({
  getMoveOutHandover: vi.fn(),
  getDepositStatement: vi.fn(),
  reportMoveOutReturned: vi.fn(),
}))

const renderPanel = (
  phase: 'awaiting-move-out' | 'awaiting-deposit-settlement' | 'settled',
  handoverStatus?: 'completed' | null
) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MoveOutPanel
        contractId="c1"
        role="tenant"
        depositAmount={10_000_000}
        phase={phase}
        handoverStatus={handoverStatus}
        gates={toMoveOutGates([
          {
            action: 'RESPOND_DEPOSIT_STATEMENT',
            actorRole: 'tenant',
            enabled: false,
            reasonCode: 'STATEMENT_NOT_AWAITING_TENANT',
            stage: 'move-out',
          },
        ])}
      />
    </QueryClientProvider>
  )

describe('MoveOutPanel', () => {
  beforeEach(() => vi.clearAllMocks())

  it.each([
    ['awaiting-move-out', 'Chờ trả nhà'],
    ['awaiting-deposit-settlement', 'Chờ quyết toán cọc'],
    ['settled', 'Đã quyết toán'],
  ] as const)('shows the %s phase as "%s"', async (phase, label) => {
    vi.mocked(api.getMoveOutHandover).mockResolvedValue(null)
    renderPanel(phase)
    expect(await screen.findByText(`Giai đoạn: ${label}`)).toBeDefined()
  })

  it('opens the deposit statement after a completed handover and leaks no codes or banned terms', async () => {
    vi.mocked(api.getMoveOutHandover).mockResolvedValue(
      makeHandover({ status: 'completed', completionReason: 'both-confirmed' })
    )
    vi.mocked(api.getDepositStatement).mockResolvedValue(
      makeStatement({ status: 'refund-recorded' })
    )
    renderPanel('awaiting-deposit-settlement')
    expect(await screen.findByText('Bảng khấu trừ cọc')).toBeDefined()
    const text = document.body.textContent ?? ''
    expect(text).not.toMatch(BANNED_TERMS)
    expect(text).not.toMatch(INTERNAL_CODE)
  })

  it('skips the move-out handover when the contract ended before move-in (BLDS 2015 Đ.328 k.2)', async () => {
    vi.mocked(api.getDepositStatement).mockResolvedValue(
      makeStatement({ status: 'draft' })
    )
    renderPanel('awaiting-deposit-settlement', null)
    expect(await screen.findByText('Bảng khấu trừ cọc')).toBeDefined()
    expect(screen.getByTestId('move-out-handover-skipped')).toBeDefined()
    expect(api.getMoveOutHandover).not.toHaveBeenCalled()
  })

  it('keeps the handover step while the move-out is still pending', async () => {
    vi.mocked(api.getMoveOutHandover).mockResolvedValue(null)
    renderPanel('awaiting-move-out', null)
    await screen.findByText('Giai đoạn: Chờ trả nhà')
    expect(screen.queryByTestId('move-out-handover-skipped')).toBeNull()
  })

  describe('returned notice after termination', () => {
    const renderTerminated = (
      role: 'tenant' | 'landlord',
      extra: Record<string, unknown> = {}
    ) =>
      render(
        <QueryClientProvider client={new QueryClient()}>
          <MoveOutPanel
            contractId="c1"
            role={role}
            depositAmount={10_000_000}
            phase="awaiting-move-out"
            handoverStatus={null}
            contractStatus="terminated"
            terminationRequestId="req-1"
            terminationEffectiveAt="2000-01-01T00:00:00.000Z"
            {...extra}
          />
        </QueryClientProvider>
      )

    it('warns about the overdue return and lets the tenant report the apartment returned', async () => {
      vi.mocked(api.getMoveOutHandover).mockResolvedValue(null)
      vi.mocked(api.reportMoveOutReturned).mockResolvedValue({
        returnedAt: '2030-03-01T05:00:00.000Z',
        note: null,
        recordDueAt: '2030-03-04T05:00:00.000Z',
      })
      const onChanged = vi.fn()
      render(
        <QueryClientProvider client={new QueryClient()}>
          <MoveOutPanel
            contractId="c1"
            role="tenant"
            depositAmount={10_000_000}
            handoverStatus={null}
            contractStatus="terminated"
            terminationRequestId="req-1"
            terminationEffectiveAt="2000-01-01T00:00:00.000Z"
            onChanged={onChanged}
          />
        </QueryClientProvider>
      )
      expect(await screen.findByText('Quá hạn trả nhà')).toBeDefined()
      fireEvent.change(screen.getByLabelText('Ngày trả nhà'), {
        target: { value: '2000-01-05' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Tôi đã trả nhà' }))
      await waitFor(() =>
        expect(api.reportMoveOutReturned).toHaveBeenCalledWith('c1', {
          returnedAt: new Date('2000-01-05T12:00:00').toISOString(),
        })
      )
      await waitFor(() => expect(onChanged).toHaveBeenCalled())
    })

    it('shows the landlord the record deadline and no report form', async () => {
      vi.mocked(api.getMoveOutHandover).mockResolvedValue(null)
      renderTerminated('landlord', {
        returnNotice: {
          returnedAt: '2999-01-01T00:00:00.000Z',
          note: null,
          recordDueAt: '2999-01-04T00:00:00.000Z',
        },
      })
      expect(await screen.findByText('Khách thuê báo đã trả nhà')).toBeDefined()
      expect(
        screen.queryByRole('button', { name: 'Tôi đã trả nhà' })
      ).toBeNull()
      const text = document.body.textContent ?? ''
      expect(text).not.toMatch(INTERNAL_CODE)
    })
  })
})
