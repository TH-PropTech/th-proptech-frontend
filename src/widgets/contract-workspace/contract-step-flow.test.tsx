import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ContractViewDto } from '@/features/contracts'
import type {
  ContractFlowStageKey,
  ContractFlowStageStatus,
  ContractFlowView,
} from '@/features/contracts'
import { ContractStepFlow } from './contract-step-flow'

const mockUseContractWorkspace = vi.hoisted(() => vi.fn())

vi.mock('@/features/move-out-settlement', async importOriginal => {
  const actual =
    await importOriginal<typeof import('@/features/move-out-settlement')>()
  return {
    ...actual,
    MoveOutPanel: (props: {
      contractId: string
      role: string
      depositAmount: number
      phase?: string
      gates?: Record<string, { enabled: boolean }>
    }) => (
      <div data-testid="move-out-panel-stub">
        {`${props.contractId}|${props.role}|${props.depositAmount}|${props.phase}|${JSON.stringify(props.gates)}`}
      </div>
    ),
  }
})

// ContractStepShell dùng useQueryClient cho nút "Làm mới"; test không bọc provider.
vi.mock('@tanstack/react-query', async importOriginal => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}))

// Mục bảo trì tự gọi API qua react-query; test này không bọc provider.
vi.mock('@/features/contract-maintenance', () => ({
  MaintenancePanel: () => <div data-testid="maintenance-panel-stub" />,
}))

vi.mock('./use-contract-workspace', () => ({
  useContractWorkspace: mockUseContractWorkspace,
}))

// LandlordReceiptsPanel calls useContractPayoutSummary (react-query); these tests
// don't wrap with a QueryClientProvider, so stub the hook directly.
vi.mock('@/entities/payout', () => ({
  useContractPayoutSummary: vi.fn().mockReturnValue({
    data: undefined,
    isLoading: false,
    error: null,
  }),
}))

const contractView: ContractViewDto = {
  contract: {
    id: 'contract-1',
    code: 'HD-001',
    status: 'fully-signed-pending-deposit',
    property: {
      id: 'property-1',
      title: 'Apartment',
      address: null,
      area: null,
      furniture: null,
      value: 0,
    },
    commercial: {
      monthlyRent: 10000000,
      deposit: 10000000,
      paymentDay: 5,
      latePenaltyRate: 0,
      terminationNoticeDays: 30,
    },
    startDate: '2030-01-01',
    endDate: '2031-01-01',
    executionMethod: 'SMARTCA',
    notarizationStatus: 'not-requested',
    executionPolicy: {
      policyId: 'policy-1',
      version: 1,
      strategy: 'SIGN_FIRST',
      depositConfirmed: false,
      activationReady: false,
      nextAction: 'Thanh toán tiền cọc',
    },
  },
  document: {
    mode: 'locked',
    revision: 1,
    lockedAt: '2030-01-01T00:00:00.000Z',
    lockedHash: 'hash-1',
    hashSchemaVersion: 1,
    legalProfile: null,
    templateVersion: 'v1',
    sections: [
      {
        id: 'section-1',
        number: 1,
        title: 'Thông tin thuê',
        content: 'Nội dung',
        protected: true,
        hash: 'section-hash',
      },
    ],
    annexes: [],
    integrity: 'valid',
  },
  parties: {
    tenant: {
      id: 'tenant-1',
      name: 'Tenant',
      role: 'tenant',
      maskedCccd: null,
      address: null,
      kycStatus: 'verified',
      hasSigned: true,
    },
    landlord: {
      id: 'landlord-1',
      name: 'Landlord',
      role: 'landlord',
      maskedCccd: null,
      address: null,
      kycStatus: 'verified',
      hasSigned: true,
    },
  },
  deposit: {
    agreementId: 'deposit-1',
    agreementCode: 'DC-001',
    amount: 10000000,
    currency: 'VND',
    status: 'pending',
    consentGiven: true,
    paidAt: null,
    txHash: null,
  },
  actions: {
    canPayDeposit: true,
    paymentReasonCode: null,
    signingEligibility: {
      eligible: false,
      reasonCode: 'DEPOSIT_REQUIRED',
      message: 'Thanh toán cọc trước khi ký',
    },
    canDownloadArtifact: true,
    artifactReasonCode: null,
    canEditContent: false,
    canLockContent: false,
  },
  access: {
    canReadWorkspace: true,
    canSign: true,
    isOriginalParticipant: true,
  },
  ledger: {
    networkMode: 'fabric',
    connectionState: 'connected',
    status: 'not-requested',
    txHash: null,
    blockNumber: null,
    verifiedAt: null,
    onChainValid: null,
  },
}

function configureHook(overrides: Record<string, unknown> = {}) {
  mockUseContractWorkspace.mockReturnValue({
    data: contractView,
    auditEvents: [],
    isLoading: false,
    error: null,
    isSigningModalOpen: false,
    isDownloadingPdf: false,
    isDownloadingDocx: false,
    isVerifyingIntegrity: false,
    integrityResult: null,
    noticeMessage: null,
    isTenant: true,
    signerName: 'Tenant',
    signerRole: 'tenant',
    setIsSigningModalOpen: vi.fn(),
    setNoticeMessage: vi.fn(),
    loadData: vi.fn(),
    handleDownloadPdf: vi.fn(),
    handleDownloadDocx: vi.fn(),
    handleVerifyIntegrity: vi.fn(),
    ...overrides,
  })
}

describe('ContractStepFlow', () => {
  it('tải lại hợp đồng khi bấm nút Làm mới ở đầu trang', async () => {
    const refresh = vi.fn().mockResolvedValue(undefined)
    configureHook({ refresh })

    render(<ContractStepFlow contractId="contract-1" step="deposit" />)
    fireEvent.click(screen.getByRole('button', { name: /làm mới hợp đồng/i }))

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
  })

  it('shows the contract summary and a PDF button on every step', () => {
    configureHook()

    render(<ContractStepFlow contractId="contract-1" step="deposit" />)

    expect(screen.getByTestId('contract-summary-card')).not.toHaveTextContent(
      'HD-001'
    )
    expect(
      screen.getByRole('button', { name: /xem bản pdf hợp đồng/i })
    ).toBeInTheDocument()
  })

  it('shows the real deposit status and amount in words instead of a blanket completed label', () => {
    configureHook()

    render(<ContractStepFlow contractId="contract-1" step="deposit" />)

    expect(screen.getByTestId('contract-stepper')).toHaveTextContent(
      'Chờ thanh toán'
    )
    expect(screen.getByTestId('deposit-amount-words')).toHaveTextContent(
      'mười triệu đồng'
    )
    expect(screen.getByTestId('step-guide')).toHaveTextContent(
      'Quy trình đặt cọc'
    )
  })

  it('renders the current step with route navigation links', () => {
    configureHook()

    render(<ContractStepFlow contractId="contract-1" step="deposit" />)

    expect(screen.getByTestId('contract-step-flow')).toBeInTheDocument()
    expect(mockUseContractWorkspace).toHaveBeenCalledWith(
      expect.objectContaining({
        contractId: 'contract-1',
        enablePolling: false,
      })
    )
    expect(screen.getByRole('link', { name: /^hợp đồng/i })).toHaveAttribute(
      'href',
      '/contracts/contract-1/steps/document'
    )
    expect(screen.getByRole('link', { name: /quay lại/i })).toHaveAttribute(
      'href',
      '/contracts/contract-1/steps/signing'
    )
  })

  it('shows loading state before contract data is available', () => {
    configureHook({ isLoading: true, data: null })

    render(<ContractStepFlow contractId="contract-1" step="document" />)

    expect(screen.getByTestId('contract-step-flow-loading')).toBeInTheDocument()
  })

  it('guards an upcoming ledger route and points back to the active deposit step', () => {
    configureHook()

    render(<ContractStepFlow contractId="contract-1" step="ledger" />)

    expect(screen.getByTestId('contract-step-guard')).toHaveTextContent(
      /chưa đủ điều kiện/i
    )
    expect(
      screen.getByRole('link', { name: /về bước đặt cọc/i })
    ).toHaveAttribute('href', '/contracts/contract-1/steps/deposit')
  })

  it('shows Fabric ledger evidence and keeps manual verification available on the ledger route', () => {
    const handleVerifyIntegrity = vi.fn()
    configureHook({
      data: {
        ...contractView,
        contract: {
          ...contractView.contract,
          status: 'active',
          executionPolicy: {
            ...contractView.contract.executionPolicy,
            depositConfirmed: true,
            activationReady: true,
          },
        },
        parties: {
          tenant: { ...contractView.parties.tenant, hasSigned: true },
          landlord: { ...contractView.parties.landlord, hasSigned: true },
        },
        deposit: { ...contractView.deposit, status: 'paid' },
        ledger: {
          ...contractView.ledger,
          networkMode: 'fabric',
          connectionState: 'connected',
          status: 'committed',
          txHash: 'tx-123',
          blockNumber: 42,
        },
      },
      handleVerifyIntegrity,
    })

    render(<ContractStepFlow contractId="contract-1" step="ledger" />)

    expect(screen.getByTestId('network-mode-fabric')).toBeInTheDocument()
    expect(screen.getByTestId('fabric-block-number')).toHaveTextContent('#42')
    expect(screen.getByTestId('verify-integrity-btn')).toBeInTheDocument()
  })
})

describe('ContractStepFlow independent verification', () => {
  const signedBy = (tenant: boolean, landlord: boolean): ContractViewDto => ({
    ...contractView,
    parties: {
      tenant: { ...contractView.parties.tenant, hasSigned: tenant },
      landlord: { ...contractView.parties.landlord, hasSigned: landlord },
    },
  })

  it('offers the evidence package download once both parties have signed', () => {
    configureHook({ data: signedBy(true, true) })
    render(<ContractStepFlow contractId="contract-1" step="deposit" />)
    expect(
      screen.getByRole('button', { name: /tải hồ sơ hợp đồng/i })
    ).toBeInTheDocument()
  })

  it('hides the evidence package download until both parties have signed', () => {
    configureHook({ data: signedBy(true, false) })
    render(<ContractStepFlow contractId="contract-1" step="deposit" />)
    expect(
      screen.queryByRole('button', { name: /tải hồ sơ hợp đồng/i })
    ).toBeNull()
  })

  it('shows each verification layer after the integrity check', () => {
    configureHook({
      data: {
        ...signedBy(true, true),
        contract: { ...contractView.contract, status: 'active' },
      },
      integrityResult: {
        isValid: false,
        verificationStatus: 'invalid',
        message: 'Cảnh báo',
        layers: {
          offChain: { status: 'mismatch', hash: null, reason: null },
          artifact: { status: 'valid', hash: null, reason: null },
          onChain: { status: 'valid', hash: null, reason: null },
        },
        signatureIntegrity: 'not-available',
        padesSignatures: [],
      },
    })
    render(<ContractStepFlow contractId="contract-1" step="ledger" />)
    expect(screen.getByTestId('integrity-layer-offChain')).toHaveTextContent(
      'Không khớp'
    )
    expect(screen.getByTestId('integrity-overall')).toHaveTextContent(
      'Phát hiện sai lệch'
    )
    expect(screen.getByTestId('integrity-signatures')).toHaveTextContent(
      'Không kiểm tra được (chưa có bản ký số)'
    )
  })
})

describe('ContractStepFlow with server flow', () => {
  const withFlow = (
    stages: Array<[ContractFlowStageKey, ContractFlowStageStatus]>,
    activeStage: ContractFlowView['activeStage'],
    nextActions: ContractFlowView['nextActions'] = []
  ): ContractViewDto => ({
    ...contractView,
    contract: { ...contractView.contract, status: 'draft' },
    document: {
      ...contractView.document,
      mode: 'draft',
      lockedAt: null,
      lockedHash: null,
    },
    flow: {
      version: 1,
      strategy: 'SIGN_FIRST',
      stages: stages.map(([key, status]) => ({
        key,
        status,
        blockers: [],
        completedAt: null,
      })),
      activeStage,
      nextActions,
    },
  })

  it('theo flow của server cho phép "Tiếp tục" từ document sang deposit sau khi đồng ý cọc', () => {
    configureHook({
      data: withFlow(
        [
          ['document', 'done'],
          ['deposit', 'active'],
          ['signing', 'upcoming'],
          ['ledger', 'upcoming'],
        ],
        'deposit'
      ),
    })

    render(<ContractStepFlow contractId="contract-1" step="document" />)

    expect(screen.getByRole('link', { name: /tiếp tục/i })).toHaveAttribute(
      'href',
      '/contracts/contract-1/steps/deposit'
    )
  })

  it('mở bước deposit khi stage document còn active nhưng tenant có CONSENT_DEPOSIT', () => {
    configureHook({
      data: withFlow(
        [
          ['document', 'active'],
          ['deposit', 'upcoming'],
          ['signing', 'upcoming'],
          ['ledger', 'upcoming'],
        ],
        'document',
        [
          {
            action: 'CONSENT_DEPOSIT',
            actorRole: 'tenant',
            enabled: true,
            reasonCode: null,
            stage: 'deposit',
          },
        ]
      ),
    })

    render(<ContractStepFlow contractId="contract-1" step="deposit" />)

    expect(screen.queryByTestId('contract-step-guard')).not.toBeInTheDocument()
    expect(screen.getByText('Bước 2/4')).toBeInTheDocument()
  })

  it('route move-in của hợp đồng không có quyết toán hiển thị không áp dụng và liên kết về bước active', () => {
    configureHook({
      data: withFlow(
        [
          ['document', 'done'],
          ['deposit', 'active'],
          ['signing', 'upcoming'],
          ['ledger', 'upcoming'],
        ],
        'deposit'
      ),
    })

    render(<ContractStepFlow contractId="contract-1" step="move-in" />)

    expect(screen.getByTestId('contract-step-guard')).toHaveTextContent(
      /không có bước nhận nhà/i
    )
    expect(
      screen.getByRole('link', { name: /về bước đặt cọc/i })
    ).toHaveAttribute('href', '/contracts/contract-1/steps/deposit')
  })
  it('mounts the move-out panel from flow.moveOut with gates from the flow actions', () => {
    const flow: ContractFlowView = {
      version: 1,
      strategy: 'SIGN_FIRST',
      stages: [
        { key: 'ledger', status: 'done', blockers: [], completedAt: null },
        { key: 'move-out', status: 'active', blockers: [], completedAt: null },
      ],
      activeStage: 'move-out',
      nextActions: [
        {
          action: 'CONFIRM_MOVE_OUT_HANDOVER',
          actorRole: 'tenant',
          enabled: false,
          reasonCode: 'MOVE_OUT_HANDOVER_NOT_FOUND',
          stage: 'move-out',
        },
      ],
      moveOut: {
        phase: 'awaiting-move-out',
        disputed: false,
        handoverStatus: null,
        statementStatus: null,
      },
    }
    configureHook({ data: { ...contractView, flow } })

    render(<ContractStepFlow contractId="contract-1" step="move-out" />)

    expect(screen.getByTestId('contract-step-move-out')).toBeInTheDocument()
    expect(screen.getByTestId('move-out-panel-stub').textContent).toBe(
      'contract-1|tenant|10000000|awaiting-move-out|{"CONFIRM_MOVE_OUT_HANDOVER":{"enabled":false,"reasonCode":"MOVE_OUT_HANDOVER_NOT_FOUND"}}'
    )
  })

  it('tells the user the move-out step is not open yet when the server has no such stage', () => {
    configureHook()

    render(<ContractStepFlow contractId="contract-1" step="move-out" />)

    expect(screen.queryByTestId('contract-step-move-out')).toBeNull()
  })

  it('renders guidance text instead of a disabled button when next step is not unlocked', () => {
    configureHook({
      data: withFlow(
        [
          ['document', 'done'],
          ['deposit', 'active'],
          ['signing', 'upcoming'],
          ['ledger', 'upcoming'],
        ],
        'deposit'
      ),
    })

    render(<ContractStepFlow contractId="contract-1" step="deposit" />)

    expect(screen.getByTestId('step-next-guidance')).toHaveTextContent(
      'Hoàn tất đặt cọc để tiếp tục'
    )
    expect(
      screen.queryByRole('link', { name: /Hoàn tất đặt cọc để tiếp tục/i })
    ).toBeNull()
  })
})
