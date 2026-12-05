import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ContractReviewPanel,
  type ContractReviewPanelProps,
} from './contract-review-panel'

const api = vi.hoisted(() => ({
  getContractReview: vi.fn(),
  createContractReview: vi.fn(),
  getApartmentReviews: vi.fn(),
}))
vi.mock('../api/apartment-reviews-api', () => api)

function renderPanel(props: Partial<ContractReviewPanelProps> = {}): void {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ContractReviewPanel
        contractId="c1"
        role="tenant"
        contractEnded
        {...props}
      />
    </QueryClientProvider>
  )
}

describe('ContractReviewPanel', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('hợp đồng chưa kết thúc: không hiện gì', () => {
    renderPanel({ contractEnded: false })
    expect(screen.queryByTestId('contract-review-panel')).toBeNull()
  })

  it('khách thuê chấm đủ 4 tiêu chí và nhận xét rồi gửi', async () => {
    api.getContractReview.mockResolvedValue(null)
    api.createContractReview.mockResolvedValue({})
    renderPanel()
    await screen.findByTestId('contract-review-form')
    const submit = screen.getByRole('button', { name: 'Gửi đánh giá' })
    expect(submit).toHaveProperty('disabled', true)

    for (const label of [
      'Mức độ phản hồi 5 sao',
      'Chất lượng căn hộ 4 sao',
      'Hỗ trợ bảo trì 4 sao',
      'Thực hiện cam kết 5 sao',
    ]) {
      fireEvent.click(screen.getByRole('button', { name: label }))
    }
    fireEvent.change(screen.getByLabelText('Nhận xét'), {
      target: { value: 'Căn hộ sạch, chủ nhà hỗ trợ nhanh' },
    })
    fireEvent.click(submit)

    await waitFor(() =>
      expect(api.createContractReview).toHaveBeenCalledWith('c1', {
        ratings: {
          responsiveness: 5,
          quality: 4,
          maintenance: 4,
          commitment: 5,
        },
        comment: 'Căn hộ sạch, chủ nhà hỗ trợ nhanh',
      })
    )
  })

  it('đã đánh giá: hiện bản đã gửi, không còn form', async () => {
    api.getContractReview.mockResolvedValue({
      id: 'r1',
      authorName: 'Trần Minh H.',
      ratings: { responsiveness: 5, quality: 4, maintenance: 4, commitment: 5 },
      overall: 4.5,
      comment: 'Tốt',
      createdAt: '2026-11-01T00:00:00.000Z',
    })
    renderPanel()
    expect(await screen.findByTestId('contract-review-submitted')).toBeTruthy()
    expect(screen.queryByTestId('contract-review-form')).toBeNull()
  })
})
