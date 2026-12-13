import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ContractFlowAction, ContractFlowView } from '../api/contracts-api'
import { NextActionBanner } from './next-action-banner'

const flow = (
  nextActions: ContractFlowAction[],
  activeStage: ContractFlowView['activeStage'] = 'document'
): ContractFlowView => ({
  version: 1,
  strategy: 'SIGN_FIRST',
  stages: [],
  activeStage,
  nextActions,
})

const action = (
  overrides: Partial<ContractFlowAction> = {}
): ContractFlowAction => ({
  action: 'CONSENT_DEPOSIT',
  actorRole: 'tenant',
  enabled: true,
  reasonCode: null,
  stage: 'deposit',
  ...overrides,
})

describe('NextActionBanner', () => {
  it('hợp đồng đã hủy báo "đã được hủy", không nói "hoàn tất các bước"', () => {
    render(
      <NextActionBanner
        contractId="c-1"
        flow={flow([], 'completed')}
        contractStatus="cancelled"
      />
    )

    const banner = screen.getByTestId('next-action-banner')
    expect(banner).toHaveTextContent('Hợp đồng đã được hủy')
    expect(banner).toHaveTextContent('Căn hộ đã được mở lại cho thuê')
    expect(banner).not.toHaveTextContent('hoàn tất các bước')
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('không render khi response chưa có flow', () => {
    const { container } = render(
      <NextActionBanner contractId="c-1" flow={undefined} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('tenant thấy hành động đồng ý cọc và liên kết tới bước đặt cọc', () => {
    render(<NextActionBanner contractId="c-1" flow={flow([action()])} />)

    expect(screen.getByTestId('next-action-banner')).toHaveTextContent(
      'Đồng ý thỏa thuận cọc'
    )
    expect(
      screen.getByRole('link', { name: /Đồng ý thỏa thuận cọc/ })
    ).toHaveAttribute('href', '/contracts/c-1/steps/deposit')
  })

  it('sau khi đồng ý cọc, banner chuyển sang thanh toán cọc và nêu số tiền cần trả', () => {
    render(
      <NextActionBanner
        contractId="c-1"
        flow={flow([action({ action: 'PAY_DEPOSIT' })], 'deposit')}
        payableAmount={100_000}
      />
    )

    const banner = screen.getByTestId('next-action-banner')
    expect(banner).toHaveTextContent('Cần thanh toán bây giờ: 100.000 ₫')
    expect(
      screen.getByRole('link', { name: /Thanh toán cọc 100\.000 ₫/ })
    ).toHaveAttribute('href', '/contracts/c-1/steps/deposit')
  })

  it('hợp đồng đã hoàn tất không coi đối soát lưu vết là việc cần làm', () => {
    render(
      <NextActionBanner
        contractId="c-1"
        flow={flow(
          [action({ action: 'VERIFY_LEDGER', stage: 'ledger' })],
          'completed'
        )}
      />
    )

    const banner = screen.getByTestId('next-action-banner')
    expect(banner).toHaveTextContent('Hợp đồng đã hoàn tất các bước')
    expect(banner).not.toHaveTextContent('Đối soát bằng chứng lưu vết')
  })

  it('landlord không có hành động thì thấy trạng thái chờ, không có nút', () => {
    render(<NextActionBanner contractId="c-1" flow={flow([])} />)

    expect(screen.getByTestId('next-action-banner')).toHaveTextContent(
      'Đang chờ bên còn lại hoặc hệ thống'
    )
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('hành động bị tắt hiển thị lý do thay vì nút', () => {
    render(
      <NextActionBanner
        contractId="c-1"
        flow={flow([
          action({
            action: 'SIGN_SMARTCA',
            enabled: false,
            reasonCode: 'ARTIFACT_NOT_LOCKED',
            stage: 'signing',
          }),
        ])}
      />
    )

    expect(screen.getByTestId('next-action-banner')).toHaveTextContent(
      'Bản PDF hợp đồng chưa được khóa'
    )
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('hợp đồng hoàn tất thì báo hoàn tất', () => {
    render(<NextActionBanner contractId="c-1" flow={flow([], 'completed')} />)

    expect(screen.getByTestId('next-action-banner')).toHaveTextContent(
      'Hợp đồng đã hoàn tất các bước'
    )
  })
  it('hành động trả nhà bị khóa hiện lý do tiếng Việt, không lộ mã thô', () => {
    render(
      <NextActionBanner
        contractId="c-1"
        flow={flow([
          action({
            action: 'CREATE_DEPOSIT_STATEMENT',
            enabled: false,
            reasonCode: 'MOVE_OUT_HANDOVER_NOT_COMPLETED',
            stage: 'move-out',
          }),
        ])}
      />
    )

    const text = screen.getByTestId('next-action-banner').textContent ?? ''
    expect(text).toContain('Lập bảng khấu trừ cọc')
    expect(text).toContain('Cần hoàn tất biên bản trả nhà')
    expect(text).not.toMatch(/[A-Z]{3,}(_[A-Z0-9]+)+/)
  })
})
