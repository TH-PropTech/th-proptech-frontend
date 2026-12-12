import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { PropertyReviews } from './property-reviews'

const reviewsApi = vi.hoisted(() => ({
  getApartmentReviews: vi.fn(),
  getContractReview: vi.fn(),
  createContractReview: vi.fn(),
}))
vi.mock(
  '@/features/apartment-reviews/api/apartment-reviews-api',
  () => reviewsApi
)

describe('property detail data sources', () => {
  it('shows real reviews with averages and no illustrative label', async () => {
    reviewsApi.getApartmentReviews.mockResolvedValue({
      items: [
        {
          id: 'r1',
          authorName: 'Trần Minh H.',
          ratings: {
            responsiveness: 5,
            quality: 4,
            maintenance: 4,
            commitment: 5,
          },
          overall: 4.5,
          comment: 'Căn hộ sạch, chủ nhà hỗ trợ nhanh',
          createdAt: '2026-11-01T00:00:00.000Z',
        },
      ],
      count: 1,
      averages: {
        responsiveness: 5,
        quality: 4,
        maintenance: 4,
        commitment: 5,
        overall: 4.5,
      },
    })
    render(
      <QueryClientProvider client={new QueryClient()}>
        <PropertyReviews apartmentId="apt-1" />
      </QueryClientProvider>
    )
    expect(await screen.findByText('Trần Minh H.')).toBeTruthy()
    expect(screen.getByText('(1 đánh giá)')).toBeTruthy()
    expect(screen.queryByText('Dữ liệu minh hoạ')).toBeNull()
    expect(screen.queryByText(/98%/)).toBeNull()
  })

  it('shows an empty state when the apartment has no reviews', async () => {
    reviewsApi.getApartmentReviews.mockResolvedValue({
      items: [],
      count: 0,
      averages: null,
    })
    render(
      <QueryClientProvider client={new QueryClient()}>
        <PropertyReviews apartmentId="apt-2" />
      </QueryClientProvider>
    )
    expect(await screen.findByText(/Chưa có đánh giá/)).toBeTruthy()
  })
})
