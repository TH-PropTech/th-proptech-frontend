import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CancelContractCard } from './cancel-contract-card'
import { ApiClientError } from '@/shared/api'
import * as api from '../api/contracts-api'

vi.mock('../api/contracts-api', () => ({
  cancelContractBeforeActive: vi.fn(),
}))

describe('CancelContractCard', () => {
  beforeEach(() => vi.clearAllMocks())

  it('explains in plain words and cites the legal basis', () => {
    render(<CancelContractCard depositAgreementId="d1" onCancelled={vi.fn()} />)

    expect(
      screen.getByText(
        /chưa được hai bên ký đủ.*bên nào cũng có thể hủy.*không ai bị mất cọc/s
      )
    ).toBeInTheDocument()
    expect(screen.getByTestId('cancel-contract-legal-basis')).toHaveTextContent(
      'Căn cứ: khoản 9 Điều 12 hợp đồng thuê; Điều 400 và Điều 401 Bộ luật Dân sự 2015'
    )
    expect(screen.getByTestId('cancel-contract-legal-basis')).toHaveTextContent(
      'khoản 2 Điều 328 Bộ luật Dân sự 2015'
    )
  })

  it('tells when to cancel vs terminate and warns before confirming', () => {
    render(<CancelContractCard depositAgreementId="d1" onCancelled={vi.fn()} />)

    const note = screen.getByTestId('cancel-vs-terminate')
    expect(note).toHaveTextContent('chưa ký đủ')
    expect(note).toHaveTextContent('đã ký đủ, dù tiền cọc đã nộp hay chưa')
    expect(note).toHaveTextContent('Điều 422')
    expect(note).toHaveTextContent('Điều 428')
    expect(screen.queryByTestId('cancel-confirm-warning')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Hủy hợp đồng/ }))
    expect(screen.getByTestId('cancel-confirm-warning')).toHaveTextContent(
      'không thể hoàn tác'
    )
  })

  it('requires a reason, then cancels with the trimmed reason', async () => {
    vi.mocked(api.cancelContractBeforeActive).mockResolvedValue({})
    const onCancelled = vi.fn()
    render(
      <CancelContractCard depositAgreementId="d1" onCancelled={onCancelled} />
    )

    fireEvent.click(screen.getByRole('button', { name: /Hủy hợp đồng/ }))
    const confirm = screen.getByRole('button', { name: /Xác nhận hủy/ })
    expect((confirm as HTMLButtonElement).disabled).toBe(true)

    fireEvent.change(screen.getByLabelText(/Lý do hủy/), {
      target: { value: '  Đổi kế hoạch  ' },
    })
    fireEvent.click(confirm)

    await waitFor(() => expect(onCancelled).toHaveBeenCalled())
    expect(api.cancelContractBeforeActive).toHaveBeenCalledWith(
      'd1',
      'Đổi kế hoạch'
    )
  })

  it('explains when the deposit is already recorded', async () => {
    vi.mocked(api.cancelContractBeforeActive).mockRejectedValue({
      response: {
        data: { error: { code: 'DEPOSIT_CANCELLATION_NOT_ALLOWED' } },
      },
    })
    render(<CancelContractCard depositAgreementId="d1" onCancelled={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: /Hủy hợp đồng/ }))
    fireEvent.change(screen.getByLabelText(/Lý do hủy/), {
      target: { value: 'x' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận hủy/ }))

    expect(await screen.findByRole('alert')).toBeDefined()
  })

  it('says the tenant is paying the deposit right now', async () => {
    vi.mocked(api.cancelContractBeforeActive).mockRejectedValue(
      new ApiClientError('conflict', 409, {
        code: 'DEPOSIT_PAYMENT_IN_PROGRESS',
      } as never)
    )
    render(<CancelContractCard depositAgreementId="d1" onCancelled={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: /Hủy hợp đồng/ }))
    fireEvent.change(screen.getByLabelText(/Lý do hủy/), {
      target: { value: 'x' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận hủy/ }))

    expect((await screen.findByRole('alert')).textContent).toContain(
      'đang thanh toán tiền cọc'
    )
  })

  it('tells the user a fully signed contract can only be terminated', async () => {
    vi.mocked(api.cancelContractBeforeActive).mockRejectedValue(
      new ApiClientError('conflict', 409, {
        code: 'CONTRACT_ALREADY_FULLY_SIGNED',
      } as never)
    )
    render(<CancelContractCard depositAgreementId="d1" onCancelled={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: /Hủy hợp đồng/ }))
    fireEvent.change(screen.getByLabelText(/Lý do hủy/), {
      target: { value: 'x' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận hủy/ }))

    expect((await screen.findByRole('alert')).textContent).toContain(
      'chỉ chấm dứt hợp đồng'
    )
  })
})
