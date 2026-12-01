import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TerminationStatusCard } from './termination-status-card'
import type { TerminationGround, TerminationRequest } from '../api/termination'

const mockGrounds: TerminationGround[] = [
  {
    code: 'LNO_172_3_A',
    citation: 'Điểm a khoản 3 Điều 172 Luật Nhà ở 2023',
    description: 'Bên cho thuê không sửa chữa nhà ở khi có hư hỏng nặng',
  },
]

const baseAgreementRequest: TerminationRequest = {
  _id: 'req-agreement-1',
  contractId: 'contract-1',
  mode: 'agreement',
  initiatorRole: 'tenant',
  initiatorId: 'user-tenant',
  counterpartyId: 'user-landlord',
  groundCode: 'MUTUAL',
  reason: 'Tôi cần chuyển nơi làm việc.',
  attachments: [],
  effectiveDate: '2026-12-01',
  noticeDaysApplied: null,
  status: 'pending-counterparty',
  deliveredAt: '2026-11-08T00:00:00.000Z',
  response: null,
  documentHash:
    'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
  createdAt: '2026-11-08T00:00:00.000Z',
  updatedAt: '2026-11-08T00:00:00.000Z',
}

const baseUnilateralRequest: TerminationRequest = {
  _id: 'req-unilateral-1',
  contractId: 'contract-1',
  mode: 'unilateral',
  initiatorRole: 'tenant',
  initiatorId: 'user-tenant',
  counterpartyId: 'user-landlord',
  groundCode: 'LNO_172_3_A',
  reason: 'Chủ nhà không khắc phục trần nhà thấm dột.',
  attachments: [],
  effectiveDate: '2026-12-10',
  noticeDaysApplied: 30,
  status: 'delivered',
  deliveredAt: '2026-11-08T00:00:00.000Z',
  response: null,
  documentHash:
    'f6e5d4c3b2a1f6e5d4c3b2a1f6e5d4c3b2a1f6e5d4c3b2a1f6e5d4c3b2a1f6e5',
  createdAt: '2026-11-08T00:00:00.000Z',
  updatedAt: '2026-11-08T00:00:00.000Z',
}

describe('TerminationStatusCard', () => {
  const onAccept = vi.fn()
  const onReject = vi.fn()
  const onCancel = vi.fn()
  const onAcknowledge = vi.fn()
  const onObject = vi.fn()
  const onDownloadPdf = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    onAccept.mockResolvedValue(true)
    onReject.mockResolvedValue(true)
    onCancel.mockResolvedValue(true)
    onAcknowledge.mockResolvedValue(true)
    onObject.mockResolvedValue(true)
    onDownloadPdf.mockResolvedValue(undefined)
  })

  it('renders agreement request details with counterparty actions', async () => {
    render(
      <TerminationStatusCard
        contractId="contract-1"
        request={baseAgreementRequest}
        viewerRole="landlord"
        grounds={mockGrounds}
        onAccept={onAccept}
        onReject={onReject}
        onCancel={onCancel}
        onDownloadPdf={onDownloadPdf}
      />
    )

    expect(screen.getByTestId('termination-status-card')).toBeInTheDocument()
    expect(screen.getByText('Thỏa thuận chấm dứt')).toBeInTheDocument()
    expect(screen.getByText('Chờ bên còn lại phản hồi')).toBeInTheDocument()
    expect(screen.getByText('Khách thuê')).toBeInTheDocument()
    expect(screen.getByText('01/12/2026')).toBeInTheDocument()
    expect(screen.getByTestId('termination-reason-text')).toHaveTextContent(
      'Tôi cần chuyển nơi làm việc.'
    )

    // Counterparty sees Accept and Reject buttons
    const acceptBtn = screen.getByTestId('termination-accept-btn')
    const rejectBtn = screen.getByTestId('termination-reject-btn')
    expect(acceptBtn).toBeInTheDocument()
    expect(rejectBtn).toBeInTheDocument()

    // Accept
    fireEvent.click(acceptBtn)
    expect(onAccept).toHaveBeenCalledWith('req-agreement-1')

    // Reject opens note dialog
    fireEvent.click(rejectBtn)
    expect(screen.getByTestId('termination-note-dialog')).toBeInTheDocument()
    fireEvent.change(screen.getByTestId('termination-note-textarea'), {
      target: { value: 'Chưa đủ điều kiện thỏa thuận.' },
    })
    fireEvent.click(screen.getByTestId('termination-note-submit'))
    await waitFor(() => {
      expect(onReject).toHaveBeenCalledWith(
        'req-agreement-1',
        'Chưa đủ điều kiện thỏa thuận.'
      )
    })
  })

  it('renders cancel button for initiator in pending agreement', () => {
    render(
      <TerminationStatusCard
        contractId="contract-1"
        request={baseAgreementRequest}
        viewerRole="tenant"
        onCancel={onCancel}
      />
    )

    const cancelBtn = screen.getByTestId('termination-cancel-btn')
    expect(cancelBtn).toBeInTheDocument()
    fireEvent.click(cancelBtn)
    expect(onCancel).toHaveBeenCalledWith('req-agreement-1')
  })

  describe('withdrawing a unilateral notice', () => {
    it('lets the sender withdraw a notice the receiver has not answered', () => {
      render(
        <TerminationStatusCard
          contractId="contract-1"
          request={baseUnilateralRequest}
          viewerRole="tenant"
          onCancel={onCancel}
        />
      )

      const withdrawBtn = screen.getByTestId('termination-cancel-btn')
      expect(withdrawBtn).toHaveTextContent('Thu hồi thông báo')
      fireEvent.click(withdrawBtn)
      expect(onCancel).toHaveBeenCalledWith('req-unilateral-1')
    })

    it.each([
      [
        'acknowledged',
        { kind: 'acknowledged', at: '2026-11-09T00:00:00.000Z' },
      ],
      [
        'objection',
        {
          kind: 'objection',
          note: 'Không đồng ý',
          at: '2026-11-09T00:00:00.000Z',
        },
      ],
    ])(
      'hides the withdraw button once the receiver has responded (%s)',
      (_n, response) => {
        render(
          <TerminationStatusCard
            contractId="contract-1"
            request={
              { ...baseUnilateralRequest, response } as TerminationRequest
            }
            viewerRole="tenant"
            onCancel={onCancel}
          />
        )

        expect(screen.queryByTestId('termination-cancel-btn')).toBeNull()
      }
    )

    it('does not show the withdraw button to the receiving party', () => {
      render(
        <TerminationStatusCard
          contractId="contract-1"
          request={baseUnilateralRequest}
          viewerRole="landlord"
          onCancel={onCancel}
        />
      )

      expect(screen.queryByTestId('termination-cancel-btn')).toBeNull()
    })

    it('words the pending agreement button as a withdrawal too', () => {
      render(
        <TerminationStatusCard
          contractId="contract-1"
          request={baseAgreementRequest}
          viewerRole="tenant"
          onCancel={onCancel}
        />
      )

      expect(screen.getByTestId('termination-cancel-btn')).toHaveTextContent(
        'Thu hồi đề nghị'
      )
    })
  })

  it('renders unilateral delivered request with counterparty acknowledge and object actions', async () => {
    render(
      <TerminationStatusCard
        contractId="contract-1"
        request={baseUnilateralRequest}
        viewerRole="landlord"
        grounds={mockGrounds}
        onAcknowledge={onAcknowledge}
        onObject={onObject}
      />
    )

    expect(
      screen.getByText('Thông báo đơn phương chấm dứt')
    ).toBeInTheDocument()
    expect(
      screen.getByText('Đã gửi thông báo, chờ tới ngày chấm dứt')
    ).toBeInTheDocument()
    expect(screen.getByTestId('termination-ground-text')).toHaveTextContent(
      'Điểm a khoản 3 Điều 172 Luật Nhà ở 2023 — Bên cho thuê không sửa chữa nhà ở khi có hư hỏng nặng'
    )

    // Acknowledge and Object buttons
    const ackBtn = screen.getByTestId('termination-ack-btn')
    const objBtn = screen.getByTestId('termination-object-btn')
    expect(ackBtn).toBeInTheDocument()
    expect(objBtn).toBeInTheDocument()

    // Acknowledge
    fireEvent.click(ackBtn)
    expect(onAcknowledge).toHaveBeenCalledWith('req-unilateral-1')

    // Object
    fireEvent.click(objBtn)
    expect(screen.getByTestId('termination-note-dialog')).toBeInTheDocument()
    fireEvent.change(screen.getByTestId('termination-note-textarea'), {
      target: { value: 'Tôi đã cử thợ tới sửa hôm qua.' },
    })
    fireEvent.click(screen.getByTestId('termination-note-submit'))
    await waitFor(() => {
      expect(onObject).toHaveBeenCalledWith(
        'req-unilateral-1',
        'Tôi đã cử thợ tới sửa hôm qua.'
      )
    })
  })

  it('displays response section when counterparty has responded', () => {
    const respondedRequest: TerminationRequest = {
      ...baseUnilateralRequest,
      response: {
        kind: 'objection',
        note: 'Đã lên lịch sửa chữa ngày 15/11.',
        at: '2026-11-09T08:00:00.000Z',
      },
    }

    render(
      <TerminationStatusCard
        contractId="contract-1"
        request={respondedRequest}
        viewerRole="tenant"
        grounds={mockGrounds}
      />
    )

    const responseBox = screen.getByTestId('termination-response-box')
    expect(responseBox).toBeInTheDocument()
    expect(responseBox).toHaveTextContent('Phản hồi: Đã phản đối')
    expect(responseBox).toHaveTextContent('Đã lên lịch sửa chữa ngày 15/11.')
  })

  it('triggers PDF download when clicking PDF button', async () => {
    render(
      <TerminationStatusCard
        contractId="contract-1"
        request={baseAgreementRequest}
        onDownloadPdf={onDownloadPdf}
      />
    )

    const downloadBtn = screen.getByTestId('termination-download-pdf-btn')
    fireEvent.click(downloadBtn)
    await waitFor(() => {
      expect(onDownloadPdf).toHaveBeenCalledWith('req-agreement-1')
    })
  })

  it('does NOT leak internal UPPER_SNAKE codes outside technical details', () => {
    const { container } = render(
      <TerminationStatusCard
        contractId="contract-1"
        request={baseUnilateralRequest}
        viewerRole="tenant"
        grounds={mockGrounds}
      />
    )

    // Technical details element
    const techDetails = container.querySelector(
      '[data-testid="termination-technical-details"]'
    )
    expect(techDetails).toBeInTheDocument()

    // Clone container and remove technical details to test user-facing copy
    const userFacingClone = container.cloneNode(true) as HTMLElement
    const clonedTech = userFacingClone.querySelector(
      '[data-testid="termination-technical-details"]'
    )
    if (clonedTech && clonedTech.parentNode) {
      clonedTech.parentNode.removeChild(clonedTech)
    }

    const visibleText = userFacingClone.textContent || ''
    const upperSnakeRegex = /[A-Z]{3,}(_[A-Z0-9]+){2,}/g
    const matches = visibleText.match(upperSnakeRegex) ?? []

    expect(matches).toEqual([])
  })
})
