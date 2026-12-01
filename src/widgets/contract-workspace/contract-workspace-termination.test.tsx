import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ContractWorkspace } from './contract-workspace'
import * as contractsApi from '@/features/contracts/api/contracts-api'
import * as legalSourcesApi from '@/features/contracts/api/legal-sources-api'
import * as terminationApi from '@/features/contracts/api/termination'

vi.mock('@/features/contracts/api/contracts-api', async () => {
  const actual = await vi.importActual<typeof contractsApi>(
    '@/features/contracts/api/contracts-api'
  )
  return {
    ...actual,
    getContractView: vi.fn(),
    getContractAuditEvents: vi.fn(),
    downloadContractArtifact: vi.fn(),
    verifyContractIntegrity: vi.fn(),
    initDepositPayment: vi.fn(),
    getPublicServiceChecklist: vi.fn(),
  }
})

vi.mock('@/features/contracts/api/legal-sources-api', () => ({
  getContractPanelSources: vi.fn().mockResolvedValue([]),
}))

vi.mock('@/features/contracts/api/termination', async () => {
  const actual = await vi.importActual<typeof terminationApi>(
    '@/features/contracts/api/termination'
  )
  return {
    ...actual,
    getTerminationRequests: vi.fn(),
    getTerminationGrounds: vi.fn(),
    createTerminationRequest: vi.fn(),
    acceptTerminationRequest: vi.fn(),
    rejectTerminationRequest: vi.fn(),
    cancelTerminationRequest: vi.fn(),
    acknowledgeTerminationRequest: vi.fn(),
    objectTerminationRequest: vi.fn(),
    downloadTerminationPdf: vi.fn(),
  }
})

vi.mock('@/entities/payout', () => ({
  useContractPayoutSummary: vi.fn().mockReturnValue({
    data: undefined,
    isLoading: false,
    error: null,
  }),
}))

const activeContractView: contractsApi.ContractViewDto = {
  contract: {
    id: 'c-active-1',
    code: 'HD-2026-ACTIVE',
    status: 'active',
    property: {
      id: 'prop-1',
      title: 'Căn hộ Sunrise City',
      address: '23 Nguyễn Hữu Thọ, Q7',
      area: 75,
      furniture: 'Đầy đủ',
      value: 15000000,
    },
    commercial: {
      monthlyRent: 15000000,
      deposit: 30000000,
      paymentDay: 5,
      latePenaltyRate: 0.05,
      terminationNoticeDays: 30,
    },
    startDate: '2026-04-01T00:00:00Z',
    endDate: '2027-04-01T00:00:00Z',
    executionMethod: 'POC_ECONSENT',
    notarizationStatus: 'not-requested',
  },
  document: {
    mode: 'locked',
    revision: 1,
    lockedAt: '2026-03-14T01:00:00Z',
    lockedHash: '0xhash123456789',
    hashSchemaVersion: 1,
    legalProfile: null,
    templateVersion: '1.0',
    sections: [],
    annexes: [],
    integrity: 'valid',
  },
  parties: {
    tenant: {
      id: 'user-tenant',
      name: 'Trần Văn Thuê',
      role: 'tenant',
      maskedCccd: '079***111',
      address: 'Hà Nội',
      kycStatus: 'verified',
      hasSigned: true,
    },
    landlord: {
      id: 'user-landlord',
      name: 'Lê Thị Chủ',
      role: 'landlord',
      maskedCccd: '079***222',
      address: 'TP.HCM',
      kycStatus: 'verified',
      hasSigned: true,
    },
  },
  deposit: {
    agreementId: 'dpa-555',
    agreementCode: 'DA-555',
    status: 'paid',
    amount: 30000000,
    currency: 'VND',
    consentGiven: true,
    paidAt: '2026-03-14T02:00:00Z',
    txHash: '0xpay123',
  },
  actions: {
    canPayDeposit: false,
    paymentReasonCode: null,
    canDownloadArtifact: true,
    artifactReasonCode: null,
    signingEligibility: {
      eligible: false,
      reasonCode: 'ALREADY_SIGNED',
      message: null,
    },
  },
  ledger: {
    networkMode: 'simulation',
    status: 'confirmed-simulation',
    txHash: '0xledger123456',
    blockNumber: null,
    verifiedAt: '2026-03-14T02:10:00Z',
    onChainValid: true,
  },
  access: {
    canSign: true,
    canReadWorkspace: true,
    isOriginalParticipant: true,
  },
}

const mockGrounds: terminationApi.TerminationGround[] = [
  {
    code: 'LNO_172_3_A',
    citation: 'Điểm a khoản 3 Điều 172 Luật Nhà ở 2023',
    description: 'Bên cho thuê không sửa chữa nhà ở khi có hư hỏng nặng',
  },
]

const openUnilateralRequest: terminationApi.TerminationRequest = {
  _id: 'term-req-101',
  contractId: 'c-active-1',
  mode: 'unilateral',
  initiatorRole: 'tenant',
  initiatorId: 'user-tenant',
  counterpartyId: 'user-landlord',
  groundCode: 'LNO_172_3_A',
  reason: 'Nhà bị thấm trần nghiêm trọng nhưng không được sửa.',
  attachments: [],
  effectiveDate: '2026-12-15',
  noticeDaysApplied: 30,
  status: 'delivered',
  deliveredAt: '2026-11-08T00:00:00.000Z',
  response: null,
  documentHash: '0xdochash1234567890abcdef',
  createdAt: '2026-11-08T00:00:00.000Z',
  updatedAt: '2026-11-08T00:00:00.000Z',
}

describe('ContractWorkspace - Termination Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(contractsApi.getContractView).mockResolvedValue(
      activeContractView
    )
    vi.mocked(contractsApi.getContractAuditEvents).mockResolvedValue([])
    vi.mocked(contractsApi.getPublicServiceChecklist).mockResolvedValue({
      purpose: 'temporary-residence',
      externalProcedureCompleted: false,
      officialSourceUrl: 'https://dichvucong.bocongan.gov.vn/',
      executionMethod: 'POC_ECONSENT',
      notarizationStatus: 'not-requested',
      disclaimer: 'Hệ thống chỉ xuất checklist và bằng chứng hiện có.',
      items: [
        { id: 'locked-contract-copy', status: 'available', required: true },
        { id: 'signing-evidence', status: 'evidence-present', required: true },
        {
          id: 'notarization-or-authentication',
          status: 'required-before-submission',
          required: true,
        },
      ],
    })
    vi.mocked(legalSourcesApi.getContractPanelSources).mockResolvedValue([])
    vi.mocked(terminationApi.getTerminationGrounds).mockResolvedValue(
      mockGrounds
    )
  })

  it('displays "Chấm dứt hợp đồng" button when contract is active and no open request', async () => {
    vi.mocked(terminationApi.getTerminationRequests).mockResolvedValue([])

    render(
      <ContractWorkspace contractId="c-active-1" currentUserId="user-tenant" />
    )

    // Wait for workspace to load
    await waitFor(() => {
      expect(screen.getByTestId('contract-workspace')).toBeInTheDocument()
    })

    const triggerBtn = await screen.findByTestId('open-termination-wizard-btn')
    expect(triggerBtn).toBeInTheDocument()
    expect(triggerBtn).toHaveTextContent('Chấm dứt hợp đồng')

    // Click opens TerminationWizard
    fireEvent.click(triggerBtn)
    expect(
      await screen.findByTestId('termination-wizard-dialog')
    ).toBeInTheDocument()
  })

  it('hides the deposit and signing panels on a cancelled contract', async () => {
    vi.mocked(contractsApi.getContractView).mockResolvedValue({
      ...activeContractView,
      contract: { ...activeContractView.contract, status: 'cancelled' },
      parties: {
        tenant: { ...activeContractView.parties.tenant, hasSigned: false },
        landlord: activeContractView.parties.landlord,
      },
      deposit: { ...activeContractView.deposit!, status: 'draft' },
    })
    vi.mocked(terminationApi.getTerminationRequests).mockResolvedValue([])

    render(
      <ContractWorkspace contractId="c-active-1" currentUserId="user-tenant" />
    )

    await waitFor(() => {
      expect(screen.getByTestId('contract-workspace')).toBeInTheDocument()
    })

    expect(screen.queryByText('Đồng ý thỏa thuận cọc')).not.toBeInTheDocument()
    expect(
      screen.queryByText(/Tiến trình ký số song phương/)
    ).not.toBeInTheDocument()
  })

  it('displays TerminationStatusCard and hides trigger button when there is an open request', async () => {
    vi.mocked(terminationApi.getTerminationRequests).mockResolvedValue([
      openUnilateralRequest,
    ])

    render(
      <ContractWorkspace
        contractId="c-active-1"
        currentUserId="user-landlord"
      />
    )

    // Wait for workspace to load
    await waitFor(() => {
      expect(screen.getByTestId('contract-workspace')).toBeInTheDocument()
    })

    // TerminationStatusCard must be rendered
    const statusCard = await screen.findByTestId('termination-status-card')
    expect(statusCard).toBeInTheDocument()
    expect(statusCard).toHaveTextContent('Thông báo đơn phương chấm dứt')
    expect(statusCard).toHaveTextContent(
      'Điểm a khoản 3 Điều 172 Luật Nhà ở 2023'
    )

    // Trigger button must NOT be rendered when request is open
    expect(
      screen.queryByTestId('open-termination-wizard-btn')
    ).not.toBeInTheDocument()
  })

  it('ensures no internal UPPER_SNAKE codes leak outside technical details in workspace', async () => {
    vi.mocked(terminationApi.getTerminationRequests).mockResolvedValue([
      openUnilateralRequest,
    ])

    const { container } = render(
      <ContractWorkspace
        contractId="c-active-1"
        currentUserId="user-landlord"
      />
    )

    await waitFor(() => {
      expect(screen.getByTestId('termination-status-card')).toBeInTheDocument()
    })

    // Remove technical details sections
    const clone = container.cloneNode(true) as HTMLElement
    const techElements = clone.querySelectorAll(
      '[data-testid="contract-technical-details"], [data-testid="termination-technical-details"]'
    )
    techElements.forEach(el => el.remove())

    // Check for banned raw identifiers like LNO_172_3_A or UPPER_SNAKE
    const visibleText = clone.textContent || ''
    const upperSnakeRegex = /[A-Z]{3,}(_[A-Z0-9]+){2,}/g
    const matches = visibleText.match(upperSnakeRegex) ?? []

    expect(matches).toEqual([])
  })
})
