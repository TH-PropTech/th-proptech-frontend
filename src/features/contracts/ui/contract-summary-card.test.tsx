import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type {
  ContractLedgerSummary,
  ContractOverviewSnapshot,
  ContractPartyView,
} from '../api/contracts-api'
import { ContractSummaryCard } from './contract-summary-card'

const party = (
  role: ContractPartyView['role'],
  name: string
): ContractPartyView => ({
  id: `${role}-1`,
  name,
  role,
  maskedCccd: null,
  address: null,
  kycStatus: 'verified',
  hasSigned: false,
})

const contract: ContractOverviewSnapshot = {
  id: 'c-1',
  code: 'HD-2026-001',
  status: 'draft',
  property: {
    id: 'p-1',
    title: 'Căn hộ Sunrise City',
    address: '23 Nguyễn Hữu Thọ, Q7',
    area: 70,
    furniture: null,
    value: 15_000_000,
  },
  commercial: {
    monthlyRent: 15_000_000,
    deposit: 30_000_000,
    paymentDay: 5,
    durationMonths: 12,
    latePenaltyRate: 0.05,
    terminationNoticeDays: 30,
  },
  startDate: '2026-10-01T00:00:00.000Z',
  endDate: '2027-10-01T00:00:00.000Z',
  executionMethod: 'SMARTCA',
  notarizationStatus: 'not-requested',
}

const ledger: ContractLedgerSummary = {
  networkMode: 'simulation',
  status: 'pending',
  txHash: null,
  blockNumber: null,
  verifiedAt: null,
}

describe('ContractSummaryCard', () => {
  it('hiển thị các bên, căn hộ, thời hạn và tài chính', () => {
    render(
      <ContractSummaryCard
        contract={contract}
        parties={{
          tenant: party('tenant', 'Trần Văn Thuê'),
          landlord: party('landlord', 'Lê Thị Chủ'),
        }}
        ledger={ledger}
        activeStage="deposit"
      />
    )

    const card = screen.getByTestId('contract-summary-card')
    expect(card).not.toHaveTextContent('HD-2026-001')
    expect(card).toHaveTextContent('Căn hộ Sunrise City')
    expect(card).toHaveTextContent('Trần Văn Thuê')
    expect(card).toHaveTextContent('Lê Thị Chủ')
    expect(card).toHaveTextContent('12 tháng')
    expect(card).toHaveTextContent(/15\.000\.000/)
    expect(card).toHaveTextContent(/30\.000\.000/)
  })

  it('hợp đồng đã hủy hiện "Đã hủy" thay vì bước "Hoàn tất"', () => {
    render(
      <ContractSummaryCard
        contract={{ ...contract, status: 'cancelled' }}
        parties={{
          tenant: party('tenant', 'A'),
          landlord: party('landlord', 'B'),
        }}
        ledger={ledger}
        activeStage="completed"
      />
    )

    const badge = screen.getByTestId('summary-business-status')
    expect(badge).toHaveTextContent('Đã hủy')
    expect(badge).not.toHaveTextContent('Hoàn tất')
    expect(badge).not.toHaveTextContent('Bước:')
  })

  it('tách trạng thái nghiệp vụ khỏi trạng thái sổ cái', () => {
    render(
      <ContractSummaryCard
        contract={contract}
        parties={{
          tenant: party('tenant', 'A'),
          landlord: party('landlord', 'B'),
        }}
        ledger={ledger}
        activeStage="deposit"
      />
    )

    expect(
      within(screen.getByTestId('summary-business-status')).getByText('Đặt cọc')
    ).toBeInTheDocument()
    expect(
      within(screen.getByTestId('summary-ledger-status')).getByText(
        'Lưu vết: đang chờ ghi nhận (mô phỏng)'
      )
    ).toBeInTheDocument()
  })

  it('không có thời hạn thì ghi chưa xác định', () => {
    render(
      <ContractSummaryCard
        contract={{
          ...contract,
          commercial: { ...contract.commercial, durationMonths: null },
        }}
        parties={{
          tenant: party('tenant', 'A'),
          landlord: party('landlord', 'B'),
        }}
        ledger={{
          ...ledger,
          networkMode: 'fabric',
          status: 'confirmed-fabric',
        }}
        activeStage="completed"
      />
    )

    expect(screen.getByTestId('contract-summary-card')).toHaveTextContent(
      'Chưa xác định'
    )
    expect(screen.getByTestId('summary-ledger-status')).toHaveTextContent(
      'Đã lưu vết chống sửa đổi'
    )
    expect(screen.getByTestId('summary-business-status')).toHaveTextContent(
      'Hoàn tất'
    )
  })

  it('shows only the fee for the current party', () => {
    const props = {
      contract,
      parties: {
        tenant: party('tenant', 'A'),
        landlord: party('landlord', 'B'),
      },
      ledger,
      activeStage: 'move-in' as const,
      financialSummary: {
        initialPaymentTotal: 44_000_000,
        holdingDeposit: 14_000_000,
        securityTopUpAmount: 16_000_000,
        tenantServiceFee: 330_000,
        landlordCommission: 1_100_000,
      },
    }
    const { rerender } = render(
      <ContractSummaryCard {...props} viewerRole="tenant" />
    )
    expect(screen.getByTestId('contract-summary-card')).toHaveTextContent(
      '330.000'
    )
    expect(screen.queryByText('Hoa hồng chủ nhà')).not.toBeInTheDocument()

    rerender(<ContractSummaryCard {...props} viewerRole="landlord" />)
    expect(screen.getByTestId('contract-summary-card')).toHaveTextContent(
      '1.100.000'
    )
    expect(screen.queryByText('Phí dịch vụ khách thuê')).not.toBeInTheDocument()
  })

  it('lists the prepaid rent recorded in the contract, and nothing for legacy contracts', () => {
    const baseProps = {
      contract,
      parties: {
        tenant: party('tenant', 'A'),
        landlord: party('landlord', 'B'),
      },
      ledger,
      activeStage: 'move-in' as const,
      viewerRole: 'tenant' as const,
    }
    const summary = {
      initialPaymentTotal: 44_000_000,
      holdingDeposit: 14_000_000,
      securityTopUpAmount: 16_000_000,
      tenantServiceFee: 330_000,
      landlordCommission: 0,
    }
    const { rerender } = render(
      <ContractSummaryCard
        {...baseProps}
        financialSummary={{
          ...summary,
          prepaidRent: { policy: 'MONTHS', months: 3, amount: 45_000_000 },
        }}
      />
    )
    const card = screen.getByTestId('contract-summary-card')
    expect(card).toHaveTextContent('Tiền thuê trả trước: 3 tháng')
    expect(card).toHaveTextContent('45.000.000')

    rerender(
      <ContractSummaryCard
        {...baseProps}
        financialSummary={{
          ...summary,
          prepaidRent: { policy: 'NONE', months: 0, amount: 0 },
        }}
      />
    )
    expect(screen.getByTestId('contract-summary-card')).toHaveTextContent(
      'Tiền thuê trả trước: không (chỉ đặt cọc)'
    )

    rerender(
      <ContractSummaryCard
        {...baseProps}
        financialSummary={{ ...summary, prepaidRent: null }}
      />
    )
    expect(screen.getByTestId('contract-summary-card')).not.toHaveTextContent(
      'Tiền thuê trả trước'
    )
  })

  it('hides zero-value summary rows and groups secondary fees into collapsible details', () => {
    render(
      <ContractSummaryCard
        contract={contract}
        parties={{
          tenant: party('tenant', 'A'),
          landlord: party('landlord', 'B'),
        }}
        ledger={ledger}
        activeStage="deposit"
        viewerRole="tenant"
        financialSummary={{
          initialPaymentTotal: 0,
          holdingDeposit: 5_000_000,
          securityTopUpAmount: 0,
          tenantServiceFee: 0,
          landlordCommission: 0,
        }}
      />
    )

    const card = screen.getByTestId('contract-summary-card')
    expect(card).not.toHaveTextContent('Thanh toán ban đầu')
    expect(card).not.toHaveTextContent('Phí dịch vụ khách thuê')
    expect(
      screen.getByTestId('financial-details-collapsible')
    ).toHaveTextContent('Chi tiết khoản tiền')
  })

  it('shows expiry chip with warning tone when contract expires in less than 30 days', () => {
    const soon = new Date(Date.now() + 20 * 86_400_000).toISOString()
    render(
      <ContractSummaryCard
        contract={{ ...contract, status: 'active', endDate: soon }}
        parties={{
          tenant: party('tenant', 'A'),
          landlord: party('landlord', 'B'),
        }}
        ledger={ledger}
        activeStage="completed"
      />
    )

    const chip = screen.getByTestId('summary-expiry-chip')
    expect(chip).toHaveTextContent(/còn (19|20) ngày/)
    expect(chip.className).toContain('bg-warning-soft')
    expect(screen.getByTestId('summary-business-status').className).toContain(
      'bg-success-soft'
    )
  })
})
