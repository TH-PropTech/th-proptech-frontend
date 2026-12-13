import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { ContractWorkspace } from './contract-workspace'
import * as contractsApi from '@/features/contracts/api/contracts-api'
import * as legalSourcesApi from '@/features/contracts/api/legal-sources-api'
import { PANEL_SOURCES } from '@/features/contracts/test-fixtures/legal-sources.fixture'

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
  getContractPanelSources: vi.fn(),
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

describe('ContractWorkspace', () => {
  const mockView: contractsApi.ContractViewDto = {
    contract: {
      id: 'c-100',
      code: 'HD-2026-100',
      status: 'awaiting-signature',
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
      executionPolicy: {
        policyId: 'sign-first',
        version: 1,
        strategy: 'SIGN_FIRST',
        depositConfirmed: false,
        activationReady: false,
        nextAction: 'Chờ xác nhận tiền cọc để kích hoạt hợp đồng.',
      },
    },
    document: {
      mode: 'locked',
      revision: 2,
      lockedAt: '2026-03-14T01:00:00Z',
      lockedHash: '0xhash123456789',
      hashSchemaVersion: 1,
      legalProfile: null,
      templateVersion: '1.0',
      sections: [
        {
          id: 'sec-1',
          number: 1,
          title: 'Đối tượng hợp đồng',
          content: 'Bên A cho Bên B thuê căn hộ Sunrise City.',
          protected: true,
          hash: 'h-1',
        },
      ],
      annexes: [
        {
          id: 'anx-1',
          title: 'Phụ lục trang thiết bị',
          description: 'Danh sách bàn giao',
          required: true,
        },
      ],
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
        hasSigned: false,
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
      paymentReasonCode: 'DEPOSIT_ALREADY_PAID',
      canDownloadArtifact: true,
      artifactReasonCode: null,
      signingEligibility: {
        eligible: true,
        reasonCode: null,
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
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(contractsApi.getContractView).mockResolvedValue(mockView)
    vi.mocked(contractsApi.getContractAuditEvents).mockResolvedValue([
      {
        id: 'evt-1',
        category: 'ledger',
        eventType: 'contract.locked',
        status: 'completed',
        occurredAt: '2026-03-14T01:00:00Z',
        actorRole: 'system',
        networkMode: 'simulation',
        txHash: '0xevt1',
        blockNumber: null,
        retryable: false,
        displayCode: 'LOCKED',
        description: 'Đã khóa nội dung hợp đồng',
      },
    ])
    vi.mocked(legalSourcesApi.getContractPanelSources).mockResolvedValue(
      PANEL_SOURCES
    )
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
  })

  it('renders loading indicator initially then displays full workspace', async () => {
    render(<ContractWorkspace contractId="c-100" currentUserId="user-tenant" />)

    expect(screen.getByTestId('contract-workspace-loading')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByTestId('contract-workspace')).toBeInTheDocument()
      expect(screen.getAllByText('HD-2026-100').length).toBeGreaterThan(0)
      expect(screen.getByText('v2')).toBeInTheDocument()
      expect(
        screen.getByTestId('contract-execution-policy')
      ).toBeInTheDocument()
      expect(screen.getAllByText('Chế độ thử nghiệm').length).toBeGreaterThan(0)
      expect(
        within(screen.getByTestId('contract-status-timeline'))
          .getAllByTestId(/^step-/)
          .map(step => step.getAttribute('data-testid'))
      ).toEqual(['step-draft', 'step-sign', 'step-deposit', 'step-ledger'])
    })
  })

  it('keeps flex gap on both columns so desktop panels are not stacked flush', async () => {
    render(<ContractWorkspace contractId="c-100" currentUserId="user-tenant" />)

    const rightColumn = await screen.findByRole('complementary', {
      hidden: true,
    })
    const leftColumn = screen.getByTestId('contract-document-paper')
      .parentElement?.parentElement as HTMLElement

    for (const column of [leftColumn, rightColumn]) {
      expect(column).toHaveClass('flex-col', 'gap-6')
      expect(column).not.toHaveClass('block', 'lg:block')
    }
    expect(leftColumn).toHaveClass('flex')
    expect(rightColumn).toHaveClass('hidden', 'lg:flex')
  })

  it('exposes the mobile sections as an accessible tablist and switches panels', async () => {
    render(<ContractWorkspace contractId="c-100" currentUserId="user-tenant" />)

    const tablist = await screen.findByRole('tablist')
    const tabs = within(tablist).getAllByRole('tab')
    expect(tabs.map(tab => tab.textContent)).toEqual([
      'Hợp đồng',
      'Các bên',
      'Tiến trình',
      'Pháp lý',
      'Bằng chứng',
    ])
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')

    fireEvent.click(tabs[1] as HTMLElement)

    expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
    expect(tabs[0]).toHaveAttribute('aria-selected', 'false')
  })

  it('does not leak internal jargon into the visible workspace text', async () => {
    render(<ContractWorkspace contractId="c-100" currentUserId="user-tenant" />)

    const workspace = await screen.findByTestId('contract-workspace')
    const clone = workspace.cloneNode(true) as HTMLElement
    clone
      .querySelectorAll('[data-testid="contract-technical-details"]')
      .forEach(node => node.remove())

    expect(clone.textContent).not.toMatch(
      /Hyperledger|[Bb]lockchain|sổ cái|artifact|PoC|TxID|Digest/i
    )
  })

  it('does not leak sandbox, Fabric Ledger, eSeal, benchmark, or VND outside technical details', async () => {
    render(<ContractWorkspace contractId="c-100" currentUserId="user-tenant" />)

    const workspace = await screen.findByTestId('contract-workspace')
    const clone = workspace.cloneNode(true) as HTMLElement
    clone
      .querySelectorAll('[data-testid="contract-technical-details"]')
      .forEach(node => node.remove())

    expect(clone.textContent).not.toMatch(
      /sandbox|callback|Fabric Ledger|eSeal|benchmark|SmartCA TH|Choose Files|\bVND\b/i
    )
    expect(workspace).toHaveClass('pb-24')
  })

  it('keeps the right rail sticky on desktop and releases it in reading mode', async () => {
    render(<ContractWorkspace contractId="c-100" currentUserId="user-tenant" />)

    const rail = await screen.findByRole('complementary', {
      hidden: true,
      name: 'Tiến trình và bằng chứng hợp đồng',
    })
    expect(rail).toHaveClass('lg:sticky', 'lg:top-4', 'lg:p-1')
    expect(rail).not.toHaveClass('lg:overflow-y-auto')

    fireEvent.click(screen.getByLabelText('Mở rộng toàn màn hình'))

    expect(rail).not.toHaveClass('lg:sticky')
    expect(rail).not.toHaveClass('lg:overflow-y-auto')
  })

  it('groups rail panels into collapsible sections with sensible defaults', async () => {
    render(<ContractWorkspace contractId="c-100" currentUserId="user-tenant" />)

    const rail = await screen.findByRole('complementary', { hidden: true })
    const toggles = within(rail).getAllByRole('button', {
      hidden: true,
    })
    const byName = (name: string) =>
      toggles.find(button => button.textContent === name) as HTMLElement

    expect(byName('Tiến trình hợp đồng')).toHaveAttribute(
      'aria-expanded',
      'true'
    )
    expect(byName('Các bên tham gia')).toHaveAttribute('aria-expanded', 'true')
    expect(byName('Pháp lý và dịch vụ công')).toHaveAttribute(
      'aria-expanded',
      'false'
    )
    expect(byName('Bằng chứng và nhật ký')).toHaveAttribute(
      'aria-expanded',
      'false'
    )

    const legal = byName('Pháp lý và dịch vụ công')
    const content = document.getElementById(
      legal.getAttribute('aria-controls') as string
    ) as HTMLElement
    expect(content).toHaveClass('lg:hidden')

    fireEvent.click(legal)

    expect(legal).toHaveAttribute('aria-expanded', 'true')
    expect(content).not.toHaveClass('lg:hidden')
  })

  it('resolves the viewer from the stored login user when the route passes no currentUserId', async () => {
    window.localStorage.setItem(
      'user',
      JSON.stringify({ _id: 'user-landlord' })
    )
    try {
      render(<ContractWorkspace contractId="c-100" />)

      const landlordCard = await screen.findByTestId('party-card-landlord')
      expect(
        within(landlordCard).getByTestId('current-user-badge')
      ).toBeInTheDocument()
      expect(
        within(screen.getByTestId('party-card-tenant')).queryByTestId(
          'current-user-badge'
        )
      ).not.toBeInTheDocument()
    } finally {
      window.localStorage.removeItem('user')
    }
  })

  it('displays signing CTA when user is eligible and opens modal on click', async () => {
    render(<ContractWorkspace contractId="c-100" currentUserId="user-tenant" />)

    await waitFor(() => {
      expect(
        screen.getByTestId('signing-eligibility-banner')
      ).toBeInTheDocument()
    })

    const signBtn = screen.getByLabelText('Tiến hành ký hợp đồng điện tử')
    expect(signBtn).toBeInTheDocument()

    fireEvent.click(signBtn)

    await waitFor(() => {
      expect(screen.getByTestId('signing-ceremony-modal')).toBeInTheDocument()
    })
  })

  it('displays audit events panel with event description', async () => {
    render(<ContractWorkspace contractId="c-100" currentUserId="user-tenant" />)

    await waitFor(() => {
      expect(screen.getByTestId('audit-events-panel')).toBeInTheDocument()
      expect(screen.getByText('Đã khóa nội dung hợp đồng')).toBeInTheDocument()
    })
  })

  it('displays error message when API fails', async () => {
    vi.mocked(contractsApi.getContractView).mockRejectedValue(
      new Error('Lỗi kết nối cơ sở dữ liệu')
    )

    render(<ContractWorkspace contractId="c-100" currentUserId="user-tenant" />)

    await waitFor(() => {
      expect(screen.getByTestId('contract-workspace-error')).toBeInTheDocument()
      expect(screen.getByText('Lỗi kết nối cơ sở dữ liệu')).toBeInTheDocument()
    })
  })

  it('displays public service citation panel with direct links to portals', async () => {
    render(<ContractWorkspace contractId="c-100" currentUserId="user-tenant" />)

    await waitFor(() => {
      expect(
        screen.getByTestId('public-service-citation-panel')
      ).toBeInTheDocument()
      expect(screen.getByTestId('link-source-1.004194')).toHaveAttribute(
        'href',
        expect.stringContaining(
          'thu-tuc-hanh-chinh/019d2bf7-770b-734d-b7fb-5e1995f194f4'
        )
      )
      expect(screen.getByTestId('link-source-1.007689')).toHaveAttribute(
        'href',
        expect.stringContaining(
          'thu-tuc-hanh-chinh/019d2bfc-2d93-73ec-ba2f-8d6aef8f7950'
        )
      )
    })
  })

  it('displays bilateral signing timeline and fabric ledger evidence card in workspace', async () => {
    render(<ContractWorkspace contractId="c-100" currentUserId="user-tenant" />)

    await waitFor(() => {
      expect(
        screen.getByTestId('bilateral-signing-timeline')
      ).toBeInTheDocument()
      expect(
        screen.getByTestId('fabric-ledger-evidence-card')
      ).toBeInTheDocument()
      expect(screen.getByText('Chờ đối ứng (1/2)')).toBeInTheDocument()
    })
  })

  it('renders ContractFlowGuide and sets isActiveStep correctly and treats a legacy DEPOSIT_FIRST strategy as sign-first (signing is active while deposit-pending is unsigned)', async () => {
    vi.mocked(contractsApi.getContractView).mockResolvedValueOnce({
      ...mockView,
      contract: {
        ...mockView.contract,
        status: 'deposit-pending',
        executionPolicy: {
          ...mockView.contract.executionPolicy!,
          // Dữ liệu cũ từ API vẫn có thể trả giá trị legacy
          strategy: 'DEPOSIT_FIRST' as unknown as 'SIGN_FIRST',
        },
      },
      deposit: {
        ...mockView.deposit!,
        status: 'pending',
        paidAt: null,
        txHash: null,
      },
    })

    render(<ContractWorkspace contractId="c-100" currentUserId="user-tenant" />)

    await waitFor(() => {
      expect(screen.getByTestId('contract-flow-guide')).toBeInTheDocument()
      const signingWrapper = screen.getByTestId(
        'bilateral-signing-timeline-wrapper'
      )
      expect(signingWrapper.className).not.toContain('opacity-50')
      const depositWrapper = screen.getByTestId('deposit-payment-panel-wrapper')
      expect(depositWrapper.className).toContain('opacity-50')
      expect(depositWrapper.className).toContain('pointer-events-none')
    })
  })

  describe('termination trigger follows actions.canTerminate', () => {
    const signedUnpaidView = (
      actions: Partial<contractsApi.ContractViewDto['actions']>
    ): contractsApi.ContractViewDto => ({
      ...mockView,
      contract: {
        ...mockView.contract,
        status: 'fully-signed-pending-deposit',
      },
      actions: { ...mockView.actions, ...actions },
    })

    it('offers termination, not cancel, once both parties signed but the deposit is unpaid', async () => {
      vi.mocked(contractsApi.getContractView).mockResolvedValue(
        signedUnpaidView({ canTerminate: true, canCancel: false })
      )

      render(
        <ContractWorkspace contractId="c-100" currentUserId="user-tenant" />
      )

      expect(
        await screen.findByTestId('contract-termination-trigger-card')
      ).toBeInTheDocument()
      expect(
        screen.queryByTestId('cancel-contract-card')
      ).not.toBeInTheDocument()
    })

    it('keeps termination hidden for a pre-active contract when the server does not allow it', async () => {
      vi.mocked(contractsApi.getContractView).mockResolvedValue(
        signedUnpaidView({ canTerminate: false })
      )

      render(
        <ContractWorkspace contractId="c-100" currentUserId="user-tenant" />
      )

      await screen.findByTestId('contract-workspace')
      expect(
        screen.queryByTestId('contract-termination-trigger-card')
      ).not.toBeInTheDocument()
    })

    it('still shows termination for an active contract from an older server without canTerminate', async () => {
      vi.mocked(contractsApi.getContractView).mockResolvedValue({
        ...mockView,
        contract: { ...mockView.contract, status: 'active' },
      })

      render(
        <ContractWorkspace contractId="c-100" currentUserId="user-tenant" />
      )

      expect(
        await screen.findByTestId('contract-termination-trigger-card')
      ).toBeInTheDocument()
    })
  })

  describe('with server flow', () => {
    const draftFlowView = (
      nextActions: contractsApi.ContractFlowAction[]
    ): contractsApi.ContractViewDto => ({
      ...mockView,
      contract: {
        ...mockView.contract,
        status: 'draft',
        executionPolicy: {
          policyId: 'deposit-first',
          version: 1,
          strategy: 'SIGN_FIRST',
          depositConfirmed: false,
          activationReady: false,
          nextAction: 'Xác nhận tiền cọc trước khi ký SmartCA.',
        },
      },
      deposit: {
        agreementId: 'dpa-555',
        agreementCode: 'DA-555',
        status: 'draft',
        amount: 30000000,
        currency: 'VND',
        consentGiven: false,
        contentRevision: 1,
        contentHash: 'deposit-hash',
        paidAt: null,
        txHash: null,
      },
      flow: {
        version: 1,
        strategy: 'SIGN_FIRST',
        stages: [
          {
            key: 'document',
            status: 'active',
            blockers: [],
            completedAt: null,
          },
          {
            key: 'deposit',
            status: 'upcoming',
            blockers: [],
            completedAt: null,
          },
          {
            key: 'signing',
            status: 'upcoming',
            blockers: [],
            completedAt: null,
          },
          {
            key: 'ledger',
            status: 'upcoming',
            blockers: [],
            completedAt: null,
          },
        ],
        activeStage: 'document',
        nextActions,
      },
    })
    const consentAction: contractsApi.ContractFlowAction = {
      action: 'CONSENT_DEPOSIT',
      actorRole: 'tenant',
      enabled: true,
      reasonCode: null,
      stage: 'deposit',
    }

    it('tenant bấm được "Đồng ý thỏa thuận cọc" khi hợp đồng còn draft', async () => {
      vi.mocked(contractsApi.getContractView).mockResolvedValue(
        draftFlowView([consentAction])
      )

      render(
        <ContractWorkspace contractId="c-100" currentUserId="user-tenant" />
      )

      const consentButton = await screen.findByLabelText(
        'Đồng ý thỏa thuận cọc'
      )
      expect(consentButton).toBeEnabled()
      expect(
        screen.getByTestId('deposit-payment-panel-wrapper')
      ).not.toHaveClass('pointer-events-none')
      expect(screen.getByTestId('flow-step-document')).toHaveAttribute(
        'data-state',
        'active'
      )
    })

    it('landlord thấy trạng thái chờ khách thuê và không có nút đồng ý', async () => {
      vi.mocked(contractsApi.getContractView).mockResolvedValue(
        draftFlowView([])
      )

      render(
        <ContractWorkspace contractId="c-100" currentUserId="user-landlord" />
      )

      await screen.findByTestId('contract-workspace')
      expect(
        screen.queryByLabelText('Đồng ý thỏa thuận cọc')
      ).not.toBeInTheDocument()
      expect(screen.getByTestId('deposit-payment-panel-wrapper')).toHaveClass(
        'pointer-events-none'
      )
    })

    it('đưa mã kỹ thuật vào khối "Thông tin chi tiết" đóng sẵn, phần chính không rò rỉ từ cấm', async () => {
      render(
        <ContractWorkspace contractId="c-100" currentUserId="user-tenant" />
      )

      const details = await screen.findByTestId(
        'contract-meta-technical-details'
      )
      expect(details.hasAttribute('open')).toBe(false)
      expect(within(details).getByText('HD-2026-100')).toBeInTheDocument()

      const summary = screen.getByTestId('contract-summary-card')
      expect(summary).not.toHaveTextContent('HD-2026-100')
      expect(summary.textContent).not.toMatch(/Phí dịch vụ tenant|tenant/i)
      expect(summary.textContent).not.toMatch(/[A-Z]{3,}(_[A-Z0-9]+){2,}/)
      expect(within(details).getByText('Thử nghiệm')).toBeInTheDocument()
      expect(screen.queryByText('Lưu vết thật')).not.toBeInTheDocument()
    })

    it('thanh tab hợp đồng co nhãn vừa 390px và vẫn cuộn ngang được', async () => {
      render(
        <ContractWorkspace contractId="c-100" currentUserId="user-tenant" />
      )
      const tablist = await screen.findByRole('tablist', {
        name: 'Các phần của hợp đồng',
      })
      expect(tablist.className).toContain('overflow-x-auto')
      for (const tab of within(tablist).getAllByRole('tab')) {
        expect(tab.className).toContain('px-2.5')
        expect(tab.className).toContain('min-h-11')
      }
    })

    it('đặt thẻ tóm tắt và banner hành động kế tiếp ở đầu workspace', async () => {
      vi.mocked(contractsApi.getContractView).mockResolvedValue(
        draftFlowView([consentAction])
      )

      render(
        <ContractWorkspace contractId="c-100" currentUserId="user-tenant" />
      )

      const summary = await screen.findByTestId('contract-summary-card')
      const banner = screen.getByTestId('next-action-banner')
      const guide = screen.getByTestId('contract-flow-guide')
      expect(banner).toHaveTextContent('Đồng ý thỏa thuận cọc')
      expect(
        summary.compareDocumentPosition(banner) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
      expect(
        banner.compareDocumentPosition(guide) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
    })

    it('làm mới nền khi tab được focus lại mà không hiện spinner toàn trang', async () => {
      render(
        <ContractWorkspace contractId="c-100" currentUserId="user-tenant" />
      )
      await screen.findByTestId('contract-workspace')

      fireEvent(window, new Event('focus'))

      await waitFor(() =>
        expect(contractsApi.getContractView).toHaveBeenCalledTimes(2)
      )
      expect(
        screen.queryByTestId('contract-workspace-loading')
      ).not.toBeInTheDocument()
      expect(screen.getByTestId('contract-workspace')).toBeInTheDocument()
    })

    it('vẫn tải workspace khi audit-events lỗi ở lần tải đầu', async () => {
      vi.mocked(contractsApi.getContractAuditEvents).mockRejectedValue(
        new Error('AUDIT_UNAVAILABLE')
      )

      render(
        <ContractWorkspace contractId="c-100" currentUserId="user-tenant" />
      )

      expect(
        await screen.findByTestId('contract-workspace')
      ).toBeInTheDocument()
      expect(
        screen.queryByTestId('contract-workspace-error')
      ).not.toBeInTheDocument()
    })
  })

  describe('gateway return hint (?payment=)', () => {
    it('never shows paid when the hint says succeeded but the server says unpaid', async () => {
      vi.mocked(contractsApi.getContractView).mockResolvedValue({
        ...mockView,
        deposit: mockView.deposit
          ? {
              ...mockView.deposit,
              status: 'pending',
              paidAt: null,
              txHash: null,
            }
          : null,
      })
      window.history.replaceState(
        null,
        '',
        '/contracts/c-100?payment=succeeded&provider=zalopay'
      )

      render(<ContractWorkspace contractId="c-100" />)

      expect(
        await screen.findByText(/đang chờ cổng xác nhận giao dịch/)
      ).toBeInTheDocument()
      expect(
        screen.queryByText('Thanh toán đã được hệ thống xác nhận.')
      ).toBeNull()
      expect(window.location.search).toBe('')
    })

    it('confirms payment only from the server-reported paid deposit with purpose=deposit', async () => {
      window.history.replaceState(
        null,
        '',
        '/contracts/c-100?payment=succeeded&purpose=deposit'
      )

      render(<ContractWorkspace contractId="c-100" />)

      expect(
        await screen.findByText('Thanh toán đã được hệ thống xác nhận.')
      ).toBeInTheDocument()
      expect(window.location.search).toBe('')
    })

    it('shows failed notice for failed rent even when deposit is paid', async () => {
      window.history.replaceState(
        null,
        '',
        '/contracts/c-100?payment=failed&purpose=rent'
      )

      render(<ContractWorkspace contractId="c-100" />)

      expect(
        await screen.findByText(
          'Thanh toán chưa hoàn tất hoặc đã bị hủy. Bạn có thể thử lại.'
        )
      ).toBeInTheDocument()
      expect(
        screen.queryByText('Thanh toán đã được hệ thống xác nhận.')
      ).toBeNull()
      expect(window.location.search).toBe('')
    })

    it('never shows confirmed payment when purpose is missing even if deposit is paid', async () => {
      window.history.replaceState(
        null,
        '',
        '/contracts/c-100?payment=succeeded'
      )

      render(<ContractWorkspace contractId="c-100" />)

      expect(
        await screen.findByText(/đang chờ cổng xác nhận giao dịch/)
      ).toBeInTheDocument()
      expect(
        screen.queryByText('Thanh toán đã được hệ thống xác nhận.')
      ).toBeNull()
      expect(window.location.search).toBe('')
    })
  })

  describe('UI review density and single CTA (groups 7 & 8)', () => {
    it('shows one primary CTA with specific deposit amount and no duplicate sidebar CTA', async () => {
      vi.mocked(contractsApi.getContractView).mockResolvedValue({
        ...mockView,
        contract: {
          ...mockView.contract,
          status: 'fully-signed-pending-deposit',
        },
        deposit: {
          agreementId: 'dep-1',
          amount: 100_000,
          status: 'pending',
          paidAt: null,
          txHash: null,
        },
        parties: {
          tenant: { ...mockView.parties.tenant, hasSigned: true },
          landlord: { ...mockView.parties.landlord, hasSigned: true },
        },
        actions: {
          ...mockView.actions,
          signingEligibility: {
            eligible: false,
            reasonCode: 'ALREADY_SIGNED',
            message: null,
          },
        },
        flow: {
          version: 1,
          strategy: 'SIGN_FIRST',
          stages: [
            {
              key: 'document',
              status: 'done',
              blockers: [],
              completedAt: null,
            },
            { key: 'signing', status: 'done', blockers: [], completedAt: null },
            {
              key: 'deposit',
              status: 'active',
              blockers: [],
              completedAt: null,
            },
            {
              key: 'ledger',
              status: 'upcoming',
              blockers: [],
              completedAt: null,
            },
          ],
          activeStage: 'deposit',
          nextActions: [
            {
              action: 'PAY_DEPOSIT',
              actorRole: 'tenant',
              enabled: true,
              reasonCode: null,
              stage: 'deposit',
            },
          ],
        },
      })

      render(<ContractWorkspace contractId="c-100" />)

      const banner = await screen.findByTestId('next-action-banner')
      expect(banner).toHaveTextContent('Cần thanh toán bây giờ: 100.000 ₫')
      expect(
        within(banner).getByRole('link', { name: /Thanh toán cọc 100\.000 ₫/ })
      ).toHaveAttribute('href', '/contracts/c-100/steps/deposit')
      expect(screen.queryByTestId('contract-flow-current-step-link')).toBeNull()
    })

    it('hides zero-value financial rows and shows warning expiry chip when under 30 days', async () => {
      const soon = new Date(Date.now() + 20 * 86_400_000).toISOString()
      vi.mocked(contractsApi.getContractView).mockResolvedValue({
        ...mockView,
        contract: {
          ...mockView.contract,
          status: 'active',
          endDate: soon,
        },
        financialSummary: {
          initialPaymentTotal: 0,
          holdingDeposit: 5_000_000,
          securityTopUpAmount: 0,
          tenantServiceFee: 0,
          landlordCommission: 0,
        },
      })

      render(<ContractWorkspace contractId="c-100" />)

      const summary = await screen.findByTestId('contract-summary-card')
      expect(summary).not.toHaveTextContent('Thanh toán ban đầu')
      expect(summary).not.toHaveTextContent('Phí dịch vụ khách thuê')
      const expiryChip = screen.getByTestId('summary-expiry-chip')
      expect(expiryChip).toHaveTextContent(/còn (19|20) ngày/)
      expect(expiryChip.className).toContain('bg-warning-soft')
    })
  })
})
