import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TerminationWizard } from './termination-wizard'
import type { TerminationGround } from '../api/termination'
import {
  earliestUnilateralDate,
  TERMINATION_NO_GROUND_CODE,
  toDateInputValue,
} from '../lib/termination-labels'

const mockGrounds: TerminationGround[] = [
  {
    code: 'LNO_172_3_A',
    citation: 'Điểm a khoản 3 Điều 172 Luật Nhà ở 2023',
    description: 'Bên cho thuê không sửa chữa nhà ở khi có hư hỏng nặng',
  },
  {
    code: TERMINATION_NO_GROUND_CODE,
    citation: 'Không nêu căn cứ',
    description: 'Đơn phương chấm dứt không dựa trên căn cứ luật định',
  },
]

describe('TerminationWizard', () => {
  const onSubmit = vi.fn()
  const onClose = vi.fn()
  const onSuccess = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    onSubmit.mockResolvedValue(true)
  })

  it('renders step 1 and lets user switch mode', () => {
    render(
      <TerminationWizard
        isOpen={true}
        onClose={onClose}
        contractId="c-1"
        grounds={mockGrounds}
        onSubmit={onSubmit}
        onSuccess={onSuccess}
      />
    )

    expect(screen.getByTestId('termination-wizard-dialog')).toBeInTheDocument()
    expect(screen.getByTestId('wizard-step-1')).toBeInTheDocument()

    // Mode buttons
    const agreementBtn = screen.getByTestId('mode-agreement-button')
    const unilateralBtn = screen.getByTestId('mode-unilateral-button')
    expect(agreementBtn).toBeInTheDocument()
    expect(unilateralBtn).toBeInTheDocument()

    // Switch to unilateral
    fireEvent.click(unilateralBtn)
    fireEvent.click(screen.getByTestId('wizard-step-1-next'))

    // Should move to step 2
    expect(screen.getByTestId('wizard-step-2')).toBeInTheDocument()
  })

  it('validates empty reason and date earlier than minimum in unilateral mode', async () => {
    render(
      <TerminationWizard
        isOpen={true}
        onClose={onClose}
        contractId="c-1"
        terminationNoticeDays={30}
        grounds={mockGrounds}
        onSubmit={onSubmit}
      />
    )

    // Select unilateral
    fireEvent.click(screen.getByTestId('mode-unilateral-button'))
    fireEvent.click(screen.getByTestId('wizard-step-1-next'))

    // Step 2
    expect(screen.getByTestId('wizard-step-2')).toBeInTheDocument()

    // Try submitting without reason
    fireEvent.click(screen.getByTestId('wizard-step-2-next'))
    expect(
      screen.getByText('Vui lòng nhập lý do chấm dứt hợp đồng.')
    ).toBeInTheDocument()

    // Fill reason
    fireEvent.change(screen.getByTestId('termination-reason-textarea'), {
      target: { value: 'Chuyển chỗ ở công tác' },
    })

    // Set invalid early date (e.g. today or yesterday)
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    fireEvent.change(screen.getByTestId('termination-effective-date'), {
      target: { value: toDateInputValue(yesterday) },
    })

    fireEvent.click(screen.getByTestId('wizard-step-2-next'))
    expect(
      screen.getByText(
        /Ngày chấm dứt quá sớm so với thời hạn báo trước tối thiểu/
      )
    ).toBeInTheDocument()
  })

  it('validates date in agreement mode (must be >= today and <= contractEndDate)', async () => {
    const today = new Date()
    const endDate = new Date(today.getFullYear(), today.getMonth() + 2, 1)

    render(
      <TerminationWizard
        isOpen={true}
        onClose={onClose}
        contractId="c-1"
        contractEndDate={endDate.toISOString()}
        grounds={mockGrounds}
        onSubmit={onSubmit}
      />
    )

    // Agreement mode is default
    fireEvent.click(screen.getByTestId('wizard-step-1-next'))

    fireEvent.change(screen.getByTestId('termination-reason-textarea'), {
      target: { value: 'Hai bên thỏa thuận ngừng hợp đồng sớm' },
    })

    // Set date after contractEndDate
    const tooLate = new Date(endDate.getFullYear(), endDate.getMonth() + 1, 1)
    fireEvent.change(screen.getByTestId('termination-effective-date'), {
      target: { value: toDateInputValue(tooLate) },
    })

    fireEvent.click(screen.getByTestId('wizard-step-2-next'))
    expect(
      screen.getByText(
        /Ngày hiệu lực không được muộn hơn ngày kết thúc hợp đồng/
      )
    ).toBeInTheDocument()
  })

  describe('landlord without a legal ground', () => {
    const landlordGrounds: TerminationGround[] = [
      {
        code: 'LNO_172_2_B',
        citation: 'Điểm b khoản 2 Điều 172 Luật Nhà ở 2023',
        description: 'Bên thuê không trả đủ tiền thuê từ 03 tháng trở lên',
      },
    ]

    const openUnilateralStep2 = (grounds: TerminationGround[]): void => {
      render(
        <TerminationWizard
          isOpen={true}
          onClose={onClose}
          contractId="c-1"
          grounds={grounds}
          onSubmit={onSubmit}
          onSuccess={onSuccess}
        />
      )
      fireEvent.click(screen.getByTestId('mode-unilateral-button'))
      fireEvent.click(screen.getByTestId('wizard-step-1-next'))
    }

    it('does not offer "không nêu căn cứ" when the server did not list it', () => {
      openUnilateralStep2(landlordGrounds)

      const options = Array.from(
        screen
          .getByTestId('termination-ground-select')
          .querySelectorAll('option')
      ).map(o => o.getAttribute('value'))
      expect(options).toEqual(['LNO_172_2_B'])
    })

    it('points the landlord to the mutual agreement instead', () => {
      openUnilateralStep2(landlordGrounds)

      expect(
        screen.getByTestId('termination-no-ground-hint')
      ).toHaveTextContent(
        'Chưa có căn cứ theo luật? Hãy gửi đề nghị thỏa thuận chấm dứt'
      )
    })

    it('keeps the option and hides the hint when the server lists it (tenant)', () => {
      openUnilateralStep2(mockGrounds)

      const options = Array.from(
        screen
          .getByTestId('termination-ground-select')
          .querySelectorAll('option')
      ).map(o => o.getAttribute('value'))
      expect(options).toContain(TERMINATION_NO_GROUND_CODE)
      expect(screen.queryByTestId('termination-no-ground-hint')).toBeNull()
    })
  })

  it('displays warning alert when selecting NO_STATED_GROUND and submits', async () => {
    render(
      <TerminationWizard
        isOpen={true}
        onClose={onClose}
        contractId="c-1"
        terminationNoticeDays={30}
        grounds={mockGrounds}
        onSubmit={onSubmit}
        onSuccess={onSuccess}
      />
    )

    // Mode: Unilateral
    fireEvent.click(screen.getByTestId('mode-unilateral-button'))
    fireEvent.click(screen.getByTestId('wizard-step-1-next'))

    // Step 2: select NO_STATED_GROUND
    fireEvent.change(screen.getByTestId('termination-ground-select'), {
      target: { value: TERMINATION_NO_GROUND_CODE },
    })
    fireEvent.change(screen.getByTestId('termination-reason-textarea'), {
      target: { value: 'Cần chuyển nơi ở cá nhân.' },
    })

    const validDate = earliestUnilateralDate(new Date(), 30)
    fireEvent.change(screen.getByTestId('termination-effective-date'), {
      target: { value: validDate },
    })

    fireEvent.click(screen.getByTestId('wizard-step-2-next'))

    // Step 3
    expect(screen.getByTestId('wizard-step-3')).toBeInTheDocument()

    // Alert for NO_STATED_GROUND must be displayed
    const warning = screen.getByTestId('no-ground-warning')
    expect(warning).toBeInTheDocument()
    expect(warning).toHaveTextContent('Bộ luật Dân sự 2015')
    expect(warning).toHaveTextContent('tiền đặt cọc')
    expect(warning).toHaveTextContent('bồi thường thiệt hại')

    // Submit
    fireEvent.click(screen.getByTestId('termination-submit-button'))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          mode: 'unilateral',
          groundCode: TERMINATION_NO_GROUND_CODE,
          reason: 'Cần chuyển nơi ở cá nhân.',
          effectiveDate: validDate,
          idempotencyKey: expect.any(String),
          confirmSignature: true,
        })
      )
      expect(onSuccess).toHaveBeenCalled()
      expect(onClose).toHaveBeenCalled()
    })
  })

  it('allows navigating back from step 3 to step 2 and step 1', () => {
    render(
      <TerminationWizard
        isOpen={true}
        onClose={onClose}
        contractId="c-1"
        grounds={mockGrounds}
        onSubmit={onSubmit}
      />
    )

    fireEvent.click(screen.getByTestId('wizard-step-1-next'))
    fireEvent.change(screen.getByTestId('termination-reason-textarea'), {
      target: { value: 'Lý do' },
    })
    fireEvent.click(screen.getByTestId('wizard-step-2-next'))

    expect(screen.getByTestId('wizard-step-3')).toBeInTheDocument()

    // Back to Step 2
    fireEvent.click(screen.getByTestId('wizard-step-3-back'))
    expect(screen.getByTestId('wizard-step-2')).toBeInTheDocument()

    // Back to Step 1
    fireEvent.click(screen.getByTestId('wizard-step-2-back'))
    expect(screen.getByTestId('wizard-step-1')).toBeInTheDocument()
  })

  it('does not talk about losing a deposit when no deposit has been recorded yet', () => {
    render(
      <TerminationWizard
        isOpen={true}
        onClose={onClose}
        contractId="c-1"
        grounds={mockGrounds}
        onSubmit={onSubmit}
        onSuccess={onSuccess}
        depositRecorded={false}
      />
    )
    fireEvent.click(screen.getByTestId('mode-unilateral-button'))
    fireEvent.click(screen.getByTestId('wizard-step-1-next'))
    fireEvent.change(screen.getByTestId('termination-ground-select'), {
      target: { value: TERMINATION_NO_GROUND_CODE },
    })
    fireEvent.change(screen.getByTestId('termination-reason-textarea'), {
      target: { value: 'Cần chuyển nơi ở cá nhân.' },
    })
    fireEvent.change(screen.getByTestId('termination-effective-date'), {
      target: { value: earliestUnilateralDate(new Date(), 30) },
    })
    fireEvent.click(screen.getByTestId('wizard-step-2-next'))

    const warning = screen.getByTestId('no-ground-warning')
    expect(warning).toHaveTextContent('chưa có khoản tiền đặt cọc')
    expect(warning).toHaveTextContent('Điều 428 Bộ luật Dân sự 2015')
    expect(warning).not.toHaveTextContent('mất khoản tiền đặt cọc')
  })
})
