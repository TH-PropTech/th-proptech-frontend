import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ContractDisputeCard } from './contract-dispute-card'

vi.mock('./evidence-package-download', () => ({
  EvidencePackageDownload: () => (
    <button type="button">Tải hồ sơ hợp đồng (ZIP)</button>
  ),
}))

describe('ContractDisputeCard', () => {
  afterEach(cleanup)

  it('chưa có tranh chấp: vẫn có hướng dẫn và nút tải gói bằng chứng', () => {
    render(<ContractDisputeCard contractId="c1" canDownloadEvidence />)
    expect(screen.getByText(/không phân xử/)).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Tải hồ sơ hợp đồng (ZIP)' })
    ).toBeTruthy()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('biên bản trả phòng bị phản đối: hiện trạng thái và dẫn tới bước trả phòng', () => {
    render(
      <ContractDisputeCard
        contractId="c1"
        canDownloadEvidence
        moveOut={{
          phase: 'awaiting-deposit-settlement',
          disputed: true,
          handoverStatus: 'disputed',
          statementStatus: null,
        }}
      />
    )
    expect(
      screen.getByText('Biên bản trả phòng đang bị phản đối.')
    ).toBeTruthy()
    expect(
      screen
        .getByRole('link', { name: 'Xem bước trả phòng' })
        .getAttribute('href')
    ).toBe('/contracts/c1/steps/move-out')
  })

  it('chưa ký đủ: không có nút tải', () => {
    render(<ContractDisputeCard contractId="c1" canDownloadEvidence={false} />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})
